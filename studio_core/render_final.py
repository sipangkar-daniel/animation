#!/usr/bin/env python3
"""Single-pass fast 3D MP4 renderer using JPEG/PNG pipe, GPU NVENC (with x264 fallback), and auto QA contact sheet."""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

from capture_keyframes import make_contact_sheet
from server_util import find_chromium, load_project_json, load_studio_config, resolve_project_dir, start_studio_server


def nvenc_works() -> bool:
    res = subprocess.run(
        [
            "ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=c=black:s=256x256:d=0.1",
            "-c:v", "h264_nvenc", "-preset", "p5", "-f", "null", "-",
        ],
        capture_output=True, text=True,
    )
    return res.returncode == 0


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    ap.add_argument("--draft", action="store_true", help="Optional fast 540x960 @ 24fps draft")
    ap.add_argument("--codec", choices=["nvenc", "x264"], default="nvenc")
    ap.add_argument("--format", choices=["jpeg", "png"], default="jpeg")
    ap.add_argument("--out", default=None)
    ap.add_argument("--seconds", type=float, default=None)
    args = ap.parse_args()

    cfg = load_studio_config()
    project_dir = resolve_project_dir(args.project)
    proj = load_project_json(project_dir)
    proj_id = proj.get("project_id", project_dir.name)

    lock_path = project_dir / "01_script_audio" / "audio_lock_timestamps.json"
    vo_dur = 77.0
    if lock_path.exists():
        lock = json.loads(lock_path.read_text(encoding="utf-8-sig"))
        vo_dur = float(lock["total_duration_sec"])

    breath = float(proj.get("breath_pause_sec", cfg["defaults"]["breath_pause_sec"]))
    outro_dur = float(proj.get("outro_duration_sec", cfg["defaults"]["outro_duration_sec"]))
    seconds = float(args.seconds or proj.get("total_duration_sec") or round(vo_dur + breath + outro_dur, 3))

    is_final = not args.draft
    w, h = (1080, 1920) if is_final else (540, 960)
    fps = 30 if is_final else 24
    quality = "high" if is_final else "fast"

    use_nvenc = args.codec == "nvenc" and nvenc_works()
    if args.codec == "nvenc" and not use_nvenc:
        print("Warning: h264_nvenc unavailable, falling back to libx264")

    if args.out:
        out_path = Path(args.out)
    elif is_final:
        out_path = project_dir / "05_exports" / f"{proj_id}_final_9x16.mp4"
    else:
        out_path = project_dir / "02_storyboard_animatic" / f"{proj_id}_draft_9x16.mp4"

    out_path.parent.mkdir(parents=True, exist_ok=True)
    silent_mp4 = out_path.with_name(out_path.stem + "_silent.mp4")

    total_frames = round(seconds * fps)
    httpd, port = start_studio_server(project_dir)
    url = f"http://127.0.0.1:{port}/?record=1&quality={quality}&t=0"
    enc_label = "h264_nvenc" if use_nvenc else "libx264"
    print(f"Rendering {w}x{h} @ {fps}fps ({total_frames} frames, {seconds:.2f}s, {args.format}, {enc_label}) -> {out_path}")

    in_codec = "mjpeg" if args.format == "jpeg" else "png"
    v_enc_args = (
        ["-c:v", "h264_nvenc", "-preset", "p5", "-rc", "vbr", "-cq", "19", "-b:v", "0"]
        if use_nvenc
        else ["-c:v", "libx264", "-preset", "medium", "-crf", "17" if is_final else "20"]
    )

    ff = subprocess.Popen(
        [
            "ffmpeg", "-v", "error", "-y",
            "-f", "image2pipe", "-framerate", str(fps), "-c:v", in_codec, "-i", "-",
            "-vf", "format=yuv420p",
            *v_enc_args,
            "-pix_fmt", "yuv420p", "-profile:v", "high",
            "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
            "-r", str(fps), "-movflags", "+faststart", "-an", str(silent_mp4),
        ],
        stdin=subprocess.PIPE,
    )

    errors = []
    started = time.monotonic()
    with sync_playwright() as p:
        launch_args = ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"]
        exe = find_chromium()
        browser = p.chromium.launch(headless=True, executable_path=exe, args=launch_args)
        page = browser.new_page(viewport={"width": w, "height": h}, device_scale_factor=1)
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)

        page.goto(url, wait_until="load")
        page.wait_for_function("() => window.__ready === true || !!window.__initError", timeout=45000)
        init_err = page.evaluate("() => window.__initError || null")
        if init_err:
            sys.exit(f"Init error: {init_err}")

        gpu = page.evaluate("() => window.__gpuInfo")
        print(f"WebGL GPU: {gpu}", flush=True)

        ss_kwargs = {"type": "jpeg", "quality": 95} if args.format == "jpeg" else {"type": "png"}
        for n in range(total_frames):
            t = n / fps
            page.evaluate("(t) => window.__setTime(t)", t)
            img_bytes = page.screenshot(timeout=30000, **ss_kwargs)
            ff.stdin.write(img_bytes)
            if n % (fps * 5) == 0 or n == total_frames - 1:
                elapsed = time.monotonic() - started
                rate = (n + 1) / max(elapsed, 1e-3)
                print(f"  t={t:5.2f}s  frame {n+1}/{total_frames}  ({elapsed:.1f}s real, {rate:.1f} fps)", flush=True)

        browser.close()

    ff.stdin.close()
    if ff.wait() != 0:
        sys.exit("ffmpeg video encode failed")
    httpd.shutdown()

    if errors:
        print("Browser errors encountered:", errors)
        sys.exit(1)

    master_audio = project_dir / "04_audio" / "final_master_audio_48k.wav"
    if master_audio.exists():
        print(f"Muxing mastered 48kHz audio: {master_audio}...")
        subprocess.run(
            [
                "ffmpeg", "-v", "error", "-y",
                "-i", str(silent_mp4),
                "-i", str(master_audio),
                "-map", "0:v:0", "-map", "1:a:0",
                "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
                "-shortest", "-movflags", "+faststart", str(out_path),
            ],
            check=True,
        )
    else:
        vo_wav = project_dir / "01_script_audio" / "voiceover_v1_master.wav"
        outro_wav = Path(proj.get("outro_wav", cfg["outro_wav"]))
        outro_delay_ms = int(round((vo_dur + breath) * 1000))
        print("Muxing VO + Keprok Atuh outro audio...")
        subprocess.run(
            [
                "ffmpeg", "-v", "error", "-y",
                "-i", str(silent_mp4),
                "-i", str(vo_wav),
                "-i", str(outro_wav),
                "-filter_complex",
                "[1:a]aresample=48000,pan=stereo|c0=c0|c1=c0,volume=-6.5dB[vo];"
                f"[2:a]aresample=48000,adelay={outro_delay_ms}|{outro_delay_ms}[outro];"
                "[vo][outro]amix=inputs=2:duration=longest:normalize=0[aout]",
                "-map", "0:v:0", "-map", "[aout]",
                "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
                "-shortest", "-movflags", "+faststart", str(out_path),
            ],
            check=True,
        )

    silent_mp4.unlink(missing_ok=True)
    print(f"Done: {out_path} (total wall time: {time.monotonic() - started:.1f}s)")

    if is_final:
        # Extract QA contact sheet directly from encoded MP4
        qa_sheet = out_path.parent / "final_contact_sheet.png"
        shots = proj.get("shots", [])
        if shots:
            frames_info = []
            with tempfile.TemporaryDirectory() as td:
                for sh in shots:
                    sid = sh["id"]
                    ts = float(sh.get("keyframe_sec", 0.5 * (float(sh["start_sec"]) + float(sh["end_sec"]))))
                    fp = Path(td) / f"{sid}.png"
                    subprocess.run(
                        ["ffmpeg", "-v", "error", "-y", "-ss", f"{ts:.2f}", "-i", str(out_path), "-frames:v", "1", str(fp)],
                        check=True,
                    )
                    frames_info.append((sid, ts, fp))
                make_contact_sheet(frames_info, qa_sheet, f"{proj_id.upper()} FINAL QA ({w}x{h} @ {fps}FPS)")

        # Print ffprobe & ebur128 verification
        pr = subprocess.run(
            [
                "ffprobe", "-v", "error",
                "-show_entries", "format=duration,size,bit_rate",
                "-show_entries", "stream=codec_name,width,height,pix_fmt,r_frame_rate,sample_rate,channels",
                "-of", "default=noprint_wrappers=1", str(out_path),
            ],
            capture_output=True, text=True, check=True,
        )
        print("FFPROBE:\n" + pr.stdout.strip())
        eb = subprocess.run(
            ["ffmpeg", "-hide_banner", "-i", str(out_path), "-af", "ebur128=peak=true", "-f", "null", "-"],
            capture_output=True, text=True, check=True,
        )
        print("EBUR128:")
        eb_lines = [line.strip() for line in eb.stderr.splitlines() if any(k in line for k in ["I:", "Peak:", "Threshold:", "LRA:"])]
        for line in eb_lines[-6:]:
            print(" ", line)


if __name__ == "__main__":
    main()
