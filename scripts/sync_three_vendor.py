#!/usr/bin/env python3
"""Ensure offline three@0.169.0 is installed in tools/three-r169 and synced into 3D project vendor/three folders."""
import argparse
import shutil
import subprocess
import sys
from pathlib import Path

STUDIO_ROOT = Path(__file__).resolve().parents[1]
THREE_TOOL_DIR = STUDIO_ROOT / "tools" / "three-r169"
THREE_SRC = THREE_TOOL_DIR / "node_modules" / "three"
JSM_SUBDIRS = ["postprocessing", "shaders", "environments", "utils", "geometries"]


def ensure_three_installed():
    mod_js = THREE_SRC / "build" / "three.module.js"
    if mod_js.exists():
        print(f"three@0.169.0 already installed at {THREE_TOOL_DIR}")
        return
    THREE_TOOL_DIR.mkdir(parents=True, exist_ok=True)
    npm_cmd = shutil.which("npm")
    if not npm_cmd:
        sys.exit("npm not found on PATH. Install Node.js first.")
    print(f"Installing three@0.169.0 into {THREE_TOOL_DIR} ...")
    subprocess.run(
        [npm_cmd, "install", "--prefix", str(THREE_TOOL_DIR), "three@0.169.0", "--no-audit", "--no-fund"],
        check=True,
        shell=(sys.platform == "win32"),
    )


def sync_to_scene_dir(scene_dir: Path):
    vendor_three = scene_dir / "vendor" / "three"
    build_dst = vendor_three / "build"
    jsm_dst = vendor_three / "examples" / "jsm"
    build_dst.mkdir(parents=True, exist_ok=True)
    jsm_dst.mkdir(parents=True, exist_ok=True)

    for fname in ["three.module.js", "three.core.js"]:
        src_file = THREE_SRC / "build" / fname
        if src_file.exists():
            shutil.copy2(src_file, build_dst / fname)

    for sub in JSM_SUBDIRS:
        src_sub = THREE_SRC / "examples" / "jsm" / sub
        dst_sub = jsm_dst / sub
        if src_sub.exists():
            if dst_sub.exists():
                shutil.rmtree(dst_sub)
            shutil.copytree(src_sub, dst_sub)

    print(f"Synced vendor/three -> {vendor_three}")


def discover_threejs_scenes():
    found = []
    projects_dir = STUDIO_ROOT / "projects"
    if not projects_dir.exists():
        return found
    for index_html in projects_dir.glob("*/04_animation_render/*/index.html"):
        text = index_html.read_text(encoding="utf-8", errors="ignore")
        if "./vendor/three/build/three.module.js" in text:
            found.append(index_html.parent)
    return sorted(found)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--target", help="Sync into a specific 3D scene directory instead of auto-discovering all")
    args = ap.parse_args()

    ensure_three_installed()
    if args.target:
        sync_to_scene_dir(Path(args.target).resolve())
    else:
        scenes = discover_threejs_scenes()
        if not scenes:
            print("No 3D scenes needing vendor/three found under projects/.")
            return
        for s in scenes:
            sync_to_scene_dir(s)


if __name__ == "__main__":
    main()
