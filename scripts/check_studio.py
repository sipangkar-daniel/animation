#!/usr/bin/env python3
"""Studio readiness inspector for human developers and AI agents.

Checks OS, disk free space, GPU, Core 3D WebGL/FFmpeg tools, Optional Rust/Skia 2D
tools, and Optional Local AI Voice/Video repos inside the studio root.
"""
import argparse
import glob
import json
import os
import platform
import shutil
import subprocess
import sys
from pathlib import Path

STUDIO_ROOT = Path(__file__).resolve().parents[1]


def which_exe(name: str):
    return shutil.which(name)


def check_cmd_version(cmd_list):
    try:
        r = subprocess.run(cmd_list, capture_output=True, text=True, timeout=6)
        out = (r.stdout or r.stderr or "").strip().splitlines()
        return out[0] if out else "ok"
    except Exception:
        return None


def detect_gpu():
    smi = which_exe("nvidia-smi")
    if not smi:
        return None
    try:
        r = subprocess.run(
            [smi, "--query-gpu=name,memory.total", "--format=csv,noheader"],
            capture_output=True, text=True, timeout=5,
        )
        if r.returncode == 0 and r.stdout.strip():
            return r.stdout.strip()
    except Exception:
        pass
    return None


def check_python_pkg(mod_name: str):
    try:
        __import__(mod_name)
        return True
    except Exception:
        return False


def find_playwright_chromium():
    env_p = os.environ.get("PLAYWRIGHT_BROWSERS_PATH")
    roots = [
        Path(env_p) if env_p else STUDIO_ROOT / ".cache" / "ms-playwright",
        Path.home() / ".cache" / "ms-playwright",
        Path.home() / "Library" / "Caches" / "ms-playwright",
    ]
    for r in roots:
        if not r.exists():
            continue
        hits = glob.glob(str(r / "chromium-*" / "chrome-*" / "chrome*")) + glob.glob(
            str(r / "chromium_headless_shell-*" / "chrome-headless-shell*" / "chrome-headless-shell*")
        )
        if hits:
            return hits[-1]
    return None


def collect_report():
    usage = shutil.disk_usage(STUDIO_ROOT)
    free_gb = round(usage.free / (1024 ** 3), 2)

    ffmpeg_path = which_exe("ffmpeg")
    ffprobe_path = which_exe("ffprobe")
    node_path = which_exe("node")
    npm_path = which_exe("npm")
    cargo_path = which_exe("cargo")
    fframes_path = which_exe("cargo-fframes")
    forma_path = which_exe("forma")
    ytdlp_path = which_exe("yt-dlp")

    three_pkg = STUDIO_ROOT / "tools" / "three-r169" / "node_modules" / "three" / "build" / "three.module.js"
    chromium_exe = find_playwright_chromium()

    repos_dir = STUDIO_ROOT / "tools" / "repos"
    optional_repos = {
        "lemo-opuscar": (repos_dir / "lemo-opuscar").exists(),
        "qwen3-tts-mcp": (repos_dir / "qwen3-tts-mcp").exists(),
        "voicestudio": (repos_dir / "voicestudio").exists(),
        "ComfyUI": (repos_dir / "ComfyUI").exists(),
        "whiteboard-animation-vi": (repos_dir / "whiteboard-animation-vi").exists(),
    }

    audio_assets = STUDIO_ROOT / "assets" / "audio"
    voice_ref = any(audio_assets.glob("voice_base_*.wav")) if audio_assets.exists() else False
    outro_wav = (audio_assets / "outro_keprok_atuh.wav").exists()

    tier1 = {
        "python": sys.version.split()[0],
        "ffmpeg": ffmpeg_path,
        "ffprobe": ffprobe_path,
        "node": check_cmd_version([node_path, "--version"]) if node_path else None,
        "npm": bool(npm_path),
        "playwright": check_python_pkg("playwright"),
        "pillow": check_python_pkg("PIL"),
        "playwright_chromium": chromium_exe,
        "three_r169": str(three_pkg) if three_pkg.exists() else None,
    }
    tier2 = {
        "cargo": check_cmd_version([cargo_path, "--version"]) if cargo_path else None,
        "cargo_fframes": fframes_path,
        "forma": forma_path,
        "yt_dlp": ytdlp_path,
    }
    tier1_ready = all([
        tier1["ffmpeg"],
        tier1["ffprobe"],
        tier1["node"],
        tier1["playwright"],
        tier1["pillow"],
        tier1["playwright_chromium"],
        tier1["three_r169"],
    ])

    return {
        "studio_root": str(STUDIO_ROOT),
        "os": f"{platform.system()} {platform.release()}",
        "free_disk_gb": free_gb,
        "gpu": detect_gpu(),
        "tier1_ready": tier1_ready,
        "tier1": tier1,
        "tier2": tier2,
        "optional_repos": optional_repos,
        "custom_audio_assets": {
            "voice_base_wav": voice_ref,
            "outro_keprok_atuh_wav": outro_wav,
        },
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--json", action="store_true", help="Output machine-readable JSON")
    args = ap.parse_args()

    rep = collect_report()
    if args.json:
        print(json.dumps(rep, indent=2))
        return

    print(f"Studio Root : {rep['studio_root']}")
    print(f"OS / Disk   : {rep['os']} ({rep['free_disk_gb']} GB free)")
    print(f"GPU         : {rep['gpu'] or 'No NVIDIA GPU detected (CPU/other)'}")
    print("\n[Tier 1 — Core 3D WebGL2 + Virtual-Clock MP4 + Audio Mastering]")
    for k, v in rep["tier1"].items():
        mark = "OK  " if v else "MISS"
        print(f"  {mark}  {k:20s} : {v}")
    print(f"  ==> Tier 1 Ready: {'YES' if rep['tier1_ready'] else 'NO (see AGENT_SETUP.md)'}")

    print("\n[Tier 2 — 2D Rust/Skia GPU (fframes) + 3D CAD (forma) + yt-dlp]")
    for k, v in rep["tier2"].items():
        mark = "OK  " if v else "OPT "
        print(f"  {mark}  {k:20s} : {v}")

    print("\n[Tier 3 — Optional Local AI Voice / Video Repositories]")
    for k, v in rep["optional_repos"].items():
        mark = "OK  " if v else "OPT "
        print(f"  {mark}  {k:25s} : {'installed' if v else 'not installed'}")

    print("\n[Personal Audio Assets (gitignored)]")
    for k, v in rep["custom_audio_assets"].items():
        mark = "OK  " if v else "NONE"
        print(f"  {mark}  {k:25s} : {'present' if v else 'optional / add your own'}")


if __name__ == "__main__":
    main()
