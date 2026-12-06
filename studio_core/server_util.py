#!/usr/bin/env python3
"""Shared utilities for studio_core: multi-root HTTP server, config loader, Chromium discovery."""
from __future__ import annotations

import glob
import http.server
import json
import os
import posixpath
import socketserver
import threading
from pathlib import Path
from urllib.parse import unquote

CORE_DIR = Path(__file__).resolve().parent
CONFIG_PATH = CORE_DIR / "config.json"


def load_studio_config() -> dict:
    return json.loads(CONFIG_PATH.read_text(encoding="utf-8"))


def resolve_project_dir(project_arg: str) -> Path:
    cfg = load_studio_config()
    studio_root = Path(cfg["studio_root"])
    p = Path(project_arg)
    if not p.is_absolute():
        p = (studio_root / p).resolve()
    if not p.exists():
        raise FileNotFoundError(f"Project directory not found: {p}")
    return p


def load_project_json(project_dir: Path) -> dict:
    pjson = project_dir / "project.json"
    if not pjson.exists():
        raise FileNotFoundError(f"Missing project.json in {project_dir}")
    return json.loads(pjson.read_text(encoding="utf-8-sig"))


def find_chromium() -> str | None:
    cfg = load_studio_config()
    base = Path(os.environ.get("PLAYWRIGHT_BROWSERS_PATH", cfg["playwright_browsers_path"]))
    cands = sorted(glob.glob(str(base / "chromium-*" / "chrome-win64" / "chrome.exe")))
    if cands:
        return cands[-1]
    cands = sorted(
        glob.glob(str(base / "chromium_headless_shell-*" / "chrome-headless-shell-win64" / "chrome-headless-shell.exe"))
    )
    return cands[-1] if cands else None


def start_studio_server(project_dir: Path):
    """Serve studio_core/web at /, Three.js vendor at /vendor/three/, and project_dir at /project/."""
    cfg = load_studio_config()
    web_root = CORE_DIR / "web"
    three_root = Path(cfg["three_vendor"])
    proj_root = project_dir.resolve()

    class MultiRootHandler(http.server.SimpleHTTPRequestHandler):
        extensions_map = {
            **http.server.SimpleHTTPRequestHandler.extensions_map,
            ".js": "application/javascript; charset=utf-8",
            ".mjs": "application/javascript; charset=utf-8",
            ".json": "application/json; charset=utf-8",
            ".css": "text/css; charset=utf-8",
            ".html": "text/html; charset=utf-8",
        }

        def log_message(self, format, *args):
            return

        def do_GET(self):
            clean = self.path.split("?", 1)[0].split("#", 1)[0]
            if clean == "/project/data/captions.json":
                local_path = Path(self.translate_path(self.path))
                if not local_path.exists():
                    body = b'{"cues":[]}'
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json; charset=utf-8")
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)
                    return
            super().do_GET()

        def translate_path(self, path: str) -> str:
            clean = path.split("?", 1)[0].split("#", 1)[0]
            clean = posixpath.normpath(unquote(clean))
            parts = [p for p in clean.split("/") if p and p != ".."]

            if len(parts) >= 2 and parts[0] == "vendor" and parts[1] == "three":
                rel = parts[2:]
                base = three_root
            elif len(parts) >= 1 and parts[0] == "project":
                rel = parts[1:]
                base = proj_root
            else:
                rel = parts
                base = web_root

            target = base
            for part in rel:
                target = target / part
            return str(target)

    class ReusableTCPServer(socketserver.TCPServer):
        allow_reuse_address = True

    httpd = ReusableTCPServer(("127.0.0.1", 0), MultiRootHandler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port
