#!/usr/bin/env python3
"""Reusable voice-cloning generator reading <project>/project.json via k2-fsa/OmniVoice."""
from __future__ import annotations

import argparse
import json
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf
import torch
from omnivoice.models.omnivoice import OmniVoice
from omnivoice.utils.audio import save_audio
from omnivoice.utils.dtype import tts_dtype_name
from omnivoice.utils.lang_map import LANG_NAME_TO_ID

from server_util import load_project_json, load_studio_config, resolve_project_dir


def pick_indonesian_lang() -> str | None:
    return LANG_NAME_TO_ID.get("indonesian") or None


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True, help="Project folder path (relative to studio root or absolute)")
    args = ap.parse_args()

    cfg = load_studio_config()
    project_dir = resolve_project_dir(args.project)
    proj = load_project_json(project_dir)

    audio_dir = project_dir / "01_script_audio"
    lines_dir = audio_dir / "lines"
    lines_dir.mkdir(parents=True, exist_ok=True)

    ref_wav = Path(proj.get("ref_voice_wav", cfg["ref_voice_wav"]))
    ref_transcript = Path(proj.get("ref_voice_transcript", cfg["ref_voice_transcript"]))
    ref_text = ref_transcript.read_text(encoding="utf-8").strip()
    if not ref_text:
        raise RuntimeError(f"Reference transcript is empty: {ref_transcript}")

    speed = float(proj.get("tts_speed", cfg["defaults"]["tts_speed"]))
    segments = proj["voice_lines"]

    device = "cuda" if torch.cuda.is_available() else "cpu"
    lang_id = pick_indonesian_lang()
    print(f"Loading k2-fsa/OmniVoice on {device} (language={lang_id!r}, speed={speed})...")

    model = OmniVoice.from_pretrained(
        "k2-fsa/OmniVoice",
        device_map=device,
        dtype=getattr(torch, tts_dtype_name(device)),
        allow_tokenizer_fallback=True,
    )
    sr = int(model.sampling_rate)
    prompt = model.create_voice_clone_prompt(
        ref_audio=str(ref_wav),
        ref_text=ref_text,
        preprocess_prompt=True,
    )

    master_chunks: list[np.ndarray] = []
    timeline: list[dict] = []
    cursor_samples = 0

    for idx, seg in enumerate(segments):
        seg_id = seg["id"]
        text = seg["text"].strip()
        pause_ms = int(seg.get("pause_after_ms", 280))
        out_wav = lines_dir / f"{seg_id}.wav"

        print(f"[{idx + 1}/{len(segments)}] Generating {seg_id}: {text[:60]}...")
        audios = model.generate(
            text=text,
            language=lang_id,
            voice_clone_prompt=prompt,
            num_step=32,
            guidance_scale=2.0,
            speed=speed,
            denoise=True,
            postprocess_output=True,
        )
        save_audio(str(out_wav), audios[0], sr)

        wav_data, wav_sr = sf.read(str(out_wav), dtype="float32")
        if wav_data.ndim > 1:
            wav_data = wav_data.mean(axis=1)
        if wav_sr != sr:
            raise RuntimeError(f"Sample rate mismatch on {out_wav}: {wav_sr} != {sr}")

        start_sec = round(cursor_samples / sr, 3)
        dur_sec = round(len(wav_data) / sr, 3)
        end_sec = round((cursor_samples + len(wav_data)) / sr, 3)

        master_chunks.append(wav_data)
        cursor_samples += len(wav_data)

        pause_sec = 0.0
        if idx < len(segments) - 1 and pause_ms > 0:
            pause_samples = int(round(sr * (pause_ms / 1000.0)))
            master_chunks.append(np.zeros(pause_samples, dtype=np.float32))
            cursor_samples += pause_samples
            pause_sec = round(pause_samples / sr, 3)

        timeline.append(
            {
                "id": seg_id,
                "beat": seg.get("beat", ""),
                "start_sec": start_sec,
                "end_sec": end_sec,
                "duration_sec": dur_sec,
                "pause_after_sec": pause_sec,
                "text": text,
                "wav_path": str(out_wav),
            }
        )

    master_wav = audio_dir / "voiceover_v1_master.wav"
    master_mp3 = audio_dir / "voiceover_v1_master.mp3"
    master_audio = np.concatenate(master_chunks) if master_chunks else np.zeros(0, dtype=np.float32)
    sf.write(str(master_wav), master_audio, sr)

    subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(master_wav),
            "-codec:a", "libmp3lame", "-b:a", "192k",
            str(master_mp3),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    total_sec = round(len(master_audio) / sr, 3)
    timestamps_json = audio_dir / "audio_lock_timestamps.json"
    payload = {
        "project": proj.get("project_id", project_dir.name),
        "sampling_rate": sr,
        "total_duration_sec": total_sec,
        "reference_audio": str(ref_wav),
        "reference_transcript": ref_text,
        "master_wav": str(master_wav),
        "master_mp3": str(master_mp3),
        "segments": timeline,
    }
    timestamps_json.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Done! Master VO: {master_wav} ({total_sec}s)")


if __name__ == "__main__":
    main()
