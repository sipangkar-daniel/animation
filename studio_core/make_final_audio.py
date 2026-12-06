#!/usr/bin/env python3
"""Reusable SFX bed synthesizer & 2-pass -14.0 LUFS stereo mastering driven by project.json."""
from __future__ import annotations

import argparse
import array
import json
import math
import random
import re
import subprocess
import sys
import wave
from pathlib import Path

from server_util import load_project_json, load_studio_config, resolve_project_dir

SR = 48000


def add_note(bufL, bufR, n_samples, t_sec, freq, dur=0.45, amp=0.14, pan=0.0, harm2=0.18):
    i0 = max(0, int(t_sec * SR))
    i1 = min(n_samples, int((t_sec + dur) * SR))
    if i1 <= i0:
        return
    gL = amp * math.sqrt(0.5 * (1.0 - pan))
    gR = amp * math.sqrt(0.5 * (1.0 + pan))
    decay = 6.5 / max(dur, 0.1)
    w1 = 2.0 * math.pi * freq / SR
    w2 = w1 * 2.0
    atk_s = max(1, int(0.008 * SR))
    for k in range(i1 - i0):
        t = k / SR
        env = math.exp(-t * decay) * min(1.0, k / atk_s)
        s = (math.sin(w1 * k) + harm2 * math.sin(w2 * k)) * env
        idx = i0 + k
        bufL[idx] += s * gL
        bufR[idx] += s * gR


def add_thud(bufL, bufR, n_samples, t_sec, f0=115.0, f1=38.0, dur=0.42, amp=0.38, pan=0.0):
    i0 = max(0, int(t_sec * SR))
    i1 = min(n_samples, int((t_sec + dur) * SR))
    if i1 <= i0:
        return
    gL = amp * math.sqrt(0.5 * (1.0 - pan))
    gR = amp * math.sqrt(0.5 * (1.0 + pan))
    phase = 0.0
    atk_s = max(1, int(0.004 * SR))
    for k in range(i1 - i0):
        t = k / SR
        f = f1 + (f0 - f1) * math.exp(-t * 14.0)
        phase += 2.0 * math.pi * f / SR
        env = math.exp(-t * 8.5) * min(1.0, k / atk_s)
        s = math.sin(phase) * env
        idx = i0 + k
        bufL[idx] += s * gL
        bufR[idx] += s * gR


def add_noise_burst(bufL, bufR, n_samples, t0, t1, amp=0.12, lp_alpha=0.15, hp=False, pan=0.0, seed=1):
    i0 = max(0, int(t0 * SR))
    i1 = min(n_samples, int(t1 * SR))
    m = i1 - i0
    if m <= 10:
        return
    rng = random.Random(seed)
    gL = amp * math.sqrt(0.5 * (1.0 - pan))
    gR = amp * math.sqrt(0.5 * (1.0 + pan))
    fade = min(int(0.18 * SR), m // 3)
    acc = 0.0
    for k in range(m):
        nv = rng.uniform(-1.0, 1.0)
        acc += lp_alpha * (nv - acc)
        val = (nv - acc) if hp else acc
        env = 1.0
        if fade > 0:
            if k < fade:
                env = k / fade
            elif k > m - fade:
                env = (m - k) / fade
        s = val * env
        idx = i0 + k
        bufL[idx] += s * gL
        bufR[idx] += s * gR


def add_sweep(bufL, bufR, n_samples, t0, t1, f0, f1, amp=0.12, pan=0.0):
    i0 = max(0, int(t0 * SR))
    i1 = min(n_samples, int(t1 * SR))
    m = i1 - i0
    if m <= 10:
        return
    gL = amp * math.sqrt(0.5 * (1.0 - pan))
    gR = amp * math.sqrt(0.5 * (1.0 + pan))
    phase = 0.0
    for k in range(m):
        u = k / m
        f = f0 + (f1 - f0) * u
        phase += 2.0 * math.pi * f / SR
        env = math.sin(math.pi * u)
        s = math.sin(phase) * env
        idx = i0 + k
        bufL[idx] += s * gL
        bufR[idx] += s * gR


def build_sfx_bed(sfx_cues: list[dict], total_dur: float, vo_dur: float, out_wav: Path) -> None:
    n_samples = int(round(total_dur * SR))
    bufL = array.array("d", [0.0]) * n_samples
    bufR = array.array("d", [0.0]) * n_samples

    default_scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25]

    for idx, cue in enumerate(sfx_cues):
        ctype = cue.get("type", "noise")
        if ctype == "noise":
            add_noise_burst(
                bufL, bufR, n_samples,
                float(cue["t0"]), float(cue["t1"]),
                amp=float(cue.get("amp", 0.12)),
                lp_alpha=float(cue.get("lp_alpha", 0.08)),
                hp=bool(cue.get("hp", False)),
                pan=float(cue.get("pan", 0.0)),
                seed=int(cue.get("seed", 100 + idx)),
            )
        elif ctype == "note":
            add_note(
                bufL, bufR, n_samples,
                float(cue["t"]), float(cue["freq"]),
                dur=float(cue.get("dur", 0.45)),
                amp=float(cue.get("amp", 0.12)),
                pan=float(cue.get("pan", 0.0)),
                harm2=float(cue.get("harm2", 0.18)),
            )
        elif ctype == "thud":
            add_thud(
                bufL, bufR, n_samples,
                float(cue["t"]),
                f0=float(cue.get("f0", 115.0)),
                f1=float(cue.get("f1", 38.0)),
                dur=float(cue.get("dur", 0.42)),
                amp=float(cue.get("amp", 0.32)),
                pan=float(cue.get("pan", 0.0)),
            )
        elif ctype == "sweep":
            add_sweep(
                bufL, bufR, n_samples,
                float(cue["t0"]), float(cue["t1"]),
                float(cue["f0"]), float(cue["f1"]),
                amp=float(cue.get("amp", 0.12)),
                pan=float(cue.get("pan", 0.0)),
            )
        elif ctype == "arpeggio":
            notes = cue.get("notes", default_scale)
            t = float(cue["t0"])
            t1 = float(cue["t1"])
            step_sec = float(cue.get("step", 0.35))
            amp = float(cue.get("amp", 0.09))
            dur = float(cue.get("dur", 0.38))
            step = 0
            while t < t1:
                freq = float(notes[step % len(notes)])
                pan = float(cue.get("pan", 0.0)) + 0.2 * math.sin(step)
                add_note(bufL, bufR, n_samples, t, freq, dur=dur, amp=amp, pan=max(-0.8, min(0.8, pan)))
                t += step_sec
                step += 1

    # Fade SFX cleanly to zero before the mandatory Keprok Atuh outro
    fade0 = max(0, int((vo_dur - 0.65) * SR))
    fade1 = min(n_samples, int((vo_dur + 0.05) * SR))
    span = max(1, fade1 - fade0)
    for idx in range(fade0, fade1):
        g = 1.0 - (idx - fade0) / span
        bufL[idx] *= g
        bufR[idx] *= g
    for idx in range(fade1, n_samples):
        bufL[idx] = 0.0
        bufR[idx] = 0.0

    peak = max(max((abs(v) for v in bufL), default=0.0), max((abs(v) for v in bufR), default=0.0))
    scale_gain = (0.45 / peak) if peak > 1e-6 else 1.0

    pcm = array.array("h")
    for idx in range(n_samples):
        l_val = max(-32768, min(32767, int(bufL[idx] * scale_gain * 32767.0)))
        r_val = max(-32768, min(32767, int(bufR[idx] * scale_gain * 32767.0)))
        pcm.append(l_val)
        pcm.append(r_val)

    out_wav.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"Generated SFX bed: {out_wav}")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    args = ap.parse_args()

    cfg = load_studio_config()
    project_dir = resolve_project_dir(args.project)
    proj = load_project_json(project_dir)

    lock_path = project_dir / "01_script_audio" / "audio_lock_timestamps.json"
    lock = json.loads(lock_path.read_text(encoding="utf-8-sig"))
    vo_wav = Path(lock["master_wav"])
    vo_dur = float(lock["total_duration_sec"])

    breath = float(proj.get("breath_pause_sec", cfg["defaults"]["breath_pause_sec"]))
    outro_dur = float(proj.get("outro_duration_sec", cfg["defaults"]["outro_duration_sec"]))
    total_dur = round(float(proj.get("total_duration_sec", vo_dur + breath + outro_dur)), 3)
    outro_delay_ms = int(round((vo_dur + breath) * 1000))
    outro_wav = Path(proj.get("outro_wav", cfg["outro_wav"]))

    audio_dir = project_dir / "04_audio"
    sfx_bed = audio_dir / "sfx_bed.wav"
    mix_raw = audio_dir / "final_mix_raw.wav"
    master_wav = audio_dir / "final_master_audio_48k.wav"

    build_sfx_bed(proj.get("sfx_cues", []), total_dur, vo_dur, sfx_bed)

    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y",
            "-i", str(vo_wav),
            "-i", str(sfx_bed),
            "-i", str(outro_wav),
            "-filter_complex",
            f"[0:a]aresample=48000,pan=stereo|c0=c0|c1=c0,apad=whole_dur={total_dur:.3f},asplit=2[vo_main][vo_sc];"
            "[1:a]aresample=48000,volume=0.45[sfx];"
            "[sfx][vo_sc]sidechaincompress=threshold=0.025:ratio=4.5:attack=15:release=220[sfx_ducked];"
            f"[2:a]aresample=48000,adelay={outro_delay_ms}|{outro_delay_ms}[outro];"
            "[vo_main][sfx_ducked][outro]amix=inputs=3:duration=longest:normalize=0[aout]",
            "-map", "[aout]",
            "-c:a", "pcm_s16le", "-ar", "48000",
            str(mix_raw),
        ],
        check=True,
    )

    p1 = subprocess.run(
        [
            "ffmpeg", "-hide_banner", "-i", str(mix_raw),
            "-af", "loudnorm=I=-14.0:TP=-1.5:LRA=9:print_format=json",
            "-f", "null", "-",
        ],
        capture_output=True, text=True, check=True,
    )
    m = re.search(r"\{[\s\S]*\}", p1.stderr)
    if not m:
        sys.exit("Failed to parse loudnorm pass 1 JSON")
    stats = json.loads(m.group(0))

    af_pass2 = (
        f"loudnorm=I=-14.0:TP=-1.5:LRA=9:"
        f"measured_I={stats['input_i']}:measured_TP={stats['input_tp']}:"
        f"measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}:"
        f"offset={stats['target_offset']}:linear=true"
    )
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y",
            "-i", str(mix_raw),
            "-af", af_pass2,
            "-c:a", "pcm_s16le", "-ar", "48000",
            str(master_wav),
        ],
        check=True,
    )
    mix_raw.unlink(missing_ok=True)
    print(f"Mastered 48kHz audio: {master_wav} (total={total_dur}s, outro_delay={outro_delay_ms}ms)")

    eb = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(master_wav), "-af", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    for line in eb.stderr.splitlines():
        if any(k in line for k in ["I:", "Peak:", "Threshold:", "LRA:"]):
            print(" ", line.strip())


if __name__ == "__main__":
    main()
