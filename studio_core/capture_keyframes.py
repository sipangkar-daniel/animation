#!/usr/bin/env python3
"""Reusable 1080x1920 storyboard keyframe capture & contact sheet builder for ACC 2."""
from __future__ import annotations

import argparse
import math
import sys
import time
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

from server_util import find_chromium, load_project_json, resolve_project_dir, start_studio_server


def make_contact_sheet(frames_paths, out_path: Path, title_text: str) -> None:
    n = len(frames_paths)
    cols = 7 if n >= 7 else max(1, n)
    rows = math.ceil(n / cols)
    tw, th = 270, 480
    pad = 16
    hdr = 34
    sheet_w = cols * tw + (cols + 1) * pad
    sheet_h = rows * (th + hdr) + (rows + 1) * pad + 36
    sheet = Image.new("RGB", (sheet_w, sheet_h), (14, 22, 34))
    draw = ImageDraw.Draw(sheet)

    try:
        font = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 20)
        title_font = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 24)
    except Exception:
        font = ImageFont.load_default()
        title_font = font

    draw.text((pad, 10), title_text, fill=(255, 224, 102), font=title_font)

    for idx, (sid, tsec, fpath) in enumerate(frames_paths):
        r = idx // cols
        c = idx % cols
        x0 = pad + c * (tw + pad)
        y0 = 42 + pad + r * (th + hdr + pad)
        draw.text((x0 + 4, y0 + 4), f"{sid} ({tsec:.1f}s)", fill=(235, 242, 250), font=font)
        im = Image.open(fpath).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
        sheet.paste(im, (x0, y0 + hdr))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path, quality=95)
    print(f"Saved contact sheet: {out_path} ({sheet_w}x{sheet_h})")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    args = ap.parse_args()

    project_dir = resolve_project_dir(args.project)
    proj = load_project_json(project_dir)

    keyframes = []
    for sh in proj["shots"]:
        sid = sh["id"]
        if "keyframe_sec" in sh:
            tsec = float(sh["keyframe_sec"])
        else:
            tsec = round(0.5 * (float(sh["start_sec"]) + float(sh["end_sec"])), 2)
        keyframes.append((sid, tsec))

    storyboard_dir = project_dir / "02_storyboard_animatic"
    frames_dir = storyboard_dir / "frames_3d"
    frames_dir.mkdir(parents=True, exist_ok=True)
    contact_sheet = storyboard_dir / "storyboard_3d_contact_sheet.png"

    httpd, port = start_studio_server(project_dir)
    url = f"http://127.0.0.1:{port}/?record=1&t=0"
    print(f"Serving {project_dir} on {url}")

    errors = []
    captured = []
    with sync_playwright() as p:
        launch_args = ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"]
        exe = find_chromium()
        browser = p.chromium.launch(headless=True, executable_path=exe, args=launch_args)
        page = browser.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)

        page.goto(url, wait_until="load")
        page.wait_for_function("() => window.__ready === true || !!window.__initError", timeout=45000)
        init_err = page.evaluate("() => window.__initError || null")
        if init_err:
            sys.exit(f"Init error: {init_err}")

        gpu = page.evaluate("() => window.__gpuInfo")
        print(f"WebGL GPU: {gpu}")

        timings = []
        for sid, tsec in keyframes:
            t0 = time.perf_counter()
            page.evaluate("(t) => window.__setTime(t)", tsec)
            out_png = frames_dir / f"{sid}.png"
            page.screenshot(path=str(out_png), type="png", timeout=30000)
            dt_ms = (time.perf_counter() - t0) * 1000
            timings.append(dt_ms)
            captured.append((sid, tsec, out_png))
            print(f"  {sid} @ {tsec:5.2f}s -> {out_png.name} ({dt_ms:.0f} ms)")

        browser.close()

    httpd.shutdown()
    print(f"Average 1080x1920 frame capture time: {sum(timings) / max(1, len(timings)):.0f} ms")
    if errors:
        print("ERRORS:")
        for e in errors:
            print(" ", e)
        sys.exit(1)

    title = proj.get("contact_sheet_title", f"{proj.get('project_id', project_dir.name).upper()} STORYBOARD")
    make_contact_sheet(captured, contact_sheet, title)


if __name__ == "__main__":
    main()
