#!/usr/bin/env python3
"""Render true WYSIWYG 1080x1920 style previews directly through studio_core's Three.js engine."""
from __future__ import annotations

import argparse
import sys
import time
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

from server_util import CORE_DIR, find_chromium, load_project_json, resolve_project_dir, start_studio_server

PRESETS = [
    ("semi_realistic_pbr", "1. Semi-Realistic 3D (Rekomendasi)"),
    ("color_coded_mechanism", "2. Color-Coded Cutaway"),
    ("stylized_diorama", "3. Stylized 3D Diorama"),
    ("blueprint_cutaway", "4. Blueprint CAD Cutaway"),
    ("cel_anime_toon", "5. Cel-Shaded 80s Anime 3D"),
    ("white_maquette", "6. White Maquette (Projection)"),
]


def make_style_sheet(items: list[tuple[str, str, Path]], out_path: Path, title_text: str) -> None:
    cols = len(items)
    tw, th = 360, 640
    pad = 18
    hdr = 38
    top_title = 48
    sheet_w = cols * tw + (cols + 1) * pad
    sheet_h = top_title + th + hdr + pad * 2
    sheet = Image.new("RGB", (sheet_w, sheet_h), (14, 22, 34))
    draw = ImageDraw.Draw(sheet)

    try:
        font = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 19)
        title_font = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 25)
    except Exception:
        font = ImageFont.load_default()
        title_font = font

    draw.text((pad, 12), title_text, fill=(255, 224, 102), font=title_font)

    for idx, (_pid, label, img_path) in enumerate(items):
        x0 = pad + idx * (tw + pad)
        y0 = top_title + pad
        draw.text((x0 + 4, y0), label, fill=(235, 242, 250), font=font)
        im = Image.open(img_path).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
        sheet.paste(im, (x0, y0 + hdr))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path, quality=95)
    print(f"Saved style preview sheet: {out_path} ({sheet_w}x{sheet_h})")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", default=None, help="Project folder relative to studio root or absolute")
    ap.add_argument("--showcase", action="store_true", help="Use built-in studio_core showcase cutaway scene")
    ap.add_argument("--t", type=float, default=None, help="Timestamp in seconds to capture")
    ap.add_argument("--out-dir", default=None, help="Optional output directory")
    ap.add_argument(
        "--presets",
        default="",
        help="Optional comma-separated preset IDs to render (defaults to all PRESETS).",
    )
    args = ap.parse_args()

    if not args.project and not args.showcase:
        ap.error("Specify either --project <dir> or --showcase")

    if args.showcase:
        project_dir = CORE_DIR / "web" / "style_showcase"
        default_out = CORE_DIR / "web" / "style_showcase" / "previews"
        t_sec = 1.5 if args.t is None else float(args.t)
        title = "STUDIO CORE WYSIWYG STYLE PRESETS (SHOWCASE)"
    else:
        project_dir = resolve_project_dir(args.project)
        proj = load_project_json(project_dir)
        default_out = project_dir / "02_storyboard_animatic" / "style_previews"
        if args.t is not None:
            t_sec = float(args.t)
        elif proj.get("shots"):
            mid = proj["shots"][min(8, len(proj["shots"]) - 1)]
            t_sec = float(mid.get("keyframe_sec", 0.5 * (float(mid["start_sec"]) + float(mid["end_sec"]))))
        else:
            t_sec = 0.0
        title = f"{proj.get('project_id', project_dir.name).upper()} — WYSIWYG STYLE OPTIONS"

    out_dir = Path(args.out_dir) if args.out_dir else default_out
    out_dir.mkdir(parents=True, exist_ok=True)

    selected_ids = {s.strip() for s in args.presets.split(",") if s.strip()}
    if selected_ids:
        known = {pid for pid, _ in PRESETS}
        unknown = selected_ids - known
        if unknown:
            ap.error(f"Unknown preset ID(s) in --presets: {sorted(unknown)}")
        active_presets = [(pid, lbl) for pid, lbl in PRESETS if pid in selected_ids]
    else:
        active_presets = PRESETS

    httpd, port = start_studio_server(project_dir)
    exe = find_chromium()
    errors: list[str] = []
    rendered: list[tuple[str, str, Path]] = []

    with sync_playwright() as p:
        launch_args = ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"]
        browser = p.chromium.launch(headless=True, executable_path=exe, args=launch_args)
        page = browser.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)

        for pid, label in active_presets:
            t0 = time.perf_counter()
            url = f"http://127.0.0.1:{port}/?record=1&nocaptions=1&t={t_sec:.3f}&style={pid}"
            page.goto(url, wait_until="load")
            page.wait_for_function("() => window.__ready === true || !!window.__initError", timeout=45000)
            init_err = page.evaluate("() => window.__initError || null")
            if init_err:
                sys.exit(f"Init error ({pid}): {init_err}")
            out_png = out_dir / f"style_{pid}.png"
            page.screenshot(path=str(out_png), type="png", timeout=30000)
            dt_ms = (time.perf_counter() - t0) * 1000
            rendered.append((pid, label, out_png))
            print(f"  {pid} @ {t_sec:.2f}s -> {out_png.name} ({dt_ms:.0f} ms)")

        browser.close()

    httpd.shutdown()
    if errors:
        print("ERRORS:")
        for e in errors:
            print(" ", e)
        sys.exit(1)

    sheet_path = out_dir / "style_previews_sheet.png"
    make_style_sheet(rendered, sheet_path, title)


if __name__ == "__main__":
    main()
