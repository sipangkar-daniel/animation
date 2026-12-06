# AI Agent Setup & First Video Runbook (`AGENT_SETUP.md`)

This runbook lets any AI coding agent (Antigravity, Claude Code, Cursor, Codex, Windsurf, etc.) automatically set up a fresh clone of this studio on **Windows** or **macOS/Linux** without guesswork, while keeping caches portable inside the repository directory.

---

## Step 0: Preflight Check

In the repo root, activate the portable environment and run the readiness check:

- **Windows (PowerShell):**
  ```powershell
  . .\env.ps1
  python .\scripts\check_studio.py
  ```
- **macOS / Linux (`bash` or `zsh`):**
  ```bash
  source ./env.sh
  python3 ./scripts/check_studio.py
  ```

Inspect free disk space, GPU availability, and which tier below needs installation.

---

## Tier 1: Core Studio Setup (~5 Minutes — Works on Any OS, Even Without NVIDIA GPU)

Tier 1 enables **full Three.js WebGL2 3D animation (`three@0.169.0`), Tilt-Shift / Cutaway / Exploded-View scenes, frame-exact Playwright virtual-clock MP4 rendering, custom procedural SFX synthesis, and `-14.0 LUFS` audio mastering.**

### 1.1 Prerequisites
- **Python 3.10+** (`python --version`)
- **Node.js 18+ & npm** (`node --version`, `npm --version`)
- **FFmpeg + FFprobe** on `PATH` (or inside `.bin/`):
  - **Windows (portable, zero system clutter):** Download BtbN `ffmpeg-master-latest-win64-gpl.zip` (or `ffmpeg-n8.1-latest-win64-gpl-shared-8.1.zip` if you also plan to install Tier 2 `fframes`) into `.cache/`, extract `ffmpeg.exe` & `ffprobe.exe` into `.bin/` (or `tools/ffmpeg-shared/bin/`), and re-dot-source `. .\env.ps1`.
  - **macOS:** `brew install ffmpeg`
  - **Ubuntu/Debian:** `sudo apt-get update && sudo apt-get install -y ffmpeg`

### 1.2 Install Playwright + Pillow + Offline Chromium & Sync Three.js
Always run after activating `env.ps1` / `env.sh` so Chromium downloads into `.cache/ms-playwright/`:

```powershell
# Windows PowerShell
. .\env.ps1
python -m pip install --upgrade playwright pillow
python -m playwright install chromium
python .\scripts\sync_three_vendor.py
```

```bash
# macOS / Linux
source ./env.sh
python3 -m pip install --upgrade playwright pillow
python3 -m playwright install chromium
python3 ./scripts/sync_three_vendor.py
```

`sync_three_vendor.py` installs `three@0.169.0` into `tools/three-r169` and populates `vendor/three/` inside existing 3D projects (`projects/*/04_animation_render/*/`) so they render completely offline.

### 1.3 Verify Tier 1 Readiness
Run `python scripts/check_studio.py` again and confirm `Tier 1 Ready: YES`.
Once `Tier 1 Ready: YES`, copy `projects/_template/` to a new project folder (`projects/01_first_video/`) and follow the workflow below to render your first 3D scene!

---

## Tier 2 (Optional): 2D Rust/Skia GPU (`fframes`) + 3D CAD (`forma`) + `yt-dlp`

Install Tier 2 if you want ultra-fast Rust/Skia GPU vector motion graphics or polyhedral CAD `.glb` mesh generation.

### 2.1 `fframes` (`cargo-fframes`)
- **Requires:** Rust toolchain (`rustup` / `cargo`), FFmpeg shared dev libraries, and `libclang`.
- **CRITICAL WINDOWS RULE:** `ffmpeg-sys-fframes-9.0.0` fails bindgen against FFmpeg **9.1** (`CUarray` / `CUDA_ARRAY3D_DESCRIPTOR` error). Use **FFmpeg 8.1 GPL Shared** (`BtbN/FFmpeg-Builds` tag `ffmpeg-n8.1-latest-win64-gpl-shared-8.1.zip`), extract it to `tools/ffmpeg-shared/`, and place `libclang==18.1.1` (`pip install --target tools/libclang-pkg libclang==18.1.1`). `env.ps1` already sets `FFMPEG_DIR` and `LIBCLANG_PATH` to those exact paths!
- Install CLI: `cargo install fframes-cli` (or verify `cargo-fframes --version`).
- See `.agents/skills/fframes-video/SKILL.md` for full scene, audio, caption, and `inspect` docs.

### 2.2 `forma` & `yt-dlp`
- `forma`: Build or download binary from `https://github.com/wrong-nebula/forma` into `.bin/forma` (`SKILL.md` in `.agents/skills/forma/`).
- `yt-dlp`: Place binary from `https://github.com/yt-dlp/yt-dlp` into `.bin/yt-dlp`.

---

## Tier 3 (Optional): Local AI Voice Cloning, Whisper Captions & Generative Video (NVIDIA 6 GB+ VRAM)

For non-NVIDIA or lightweight setups, skip Tier 3 and use `edge-tts`, cloud TTS, or user-provided `.wav` recordings, plus `faster-whisper` (CPU works fine for word-level caption timestamps!).

On **NVIDIA RTX (6 GB+ VRAM)** machines:
1. **Optional Style Reference Bank (`lemo-opuscar`):**
   ```bash
   git clone --depth 1 https://github.com/lemomo-ai/lemo-opuscar tools/repos/lemo-opuscar
   ```
   (Browse `.agents/skills/lemo-opuscar/opuscar_styles_index.md` for 99 curated film/3D/motion styles.)
2. **Voice Studio / Cloning (`voicestudio` / `qwen3-tts-mcp`):**
   - `git clone --depth 1 https://github.com/debpalash/voicestudio tools/repos/voicestudio` -> create `.venv`, install deps -> launch with `./start-voicestudio.ps1`
   - `git clone --depth 1 https://github.com/arifsoul/qwen3-tts-mcp tools/repos/qwen3-tts-mcp` -> create `.venv`, install deps -> launch with `./start-qwen3-tts.ps1`
   - Optional voice sample: place your 10–15s clean narrator clip + transcript inside `assets/audio/` (see `assets/audio/README.md`).
3. **Word-Level Caption Alignment (`faster-whisper`):**
   - Install `faster-whisper` inside a local `.venv` to generate exact word timestamps (`captions.json`) matching `captions` overlays.
4. **Generative Video (`ComfyUI` + `Wan2.2` / `whiteboard-animation-vi`):**
   - `git clone --depth 1 https://github.com/Comfy-Org/ComfyUI tools/repos/ComfyUI` -> `.venv` with CUDA PyTorch -> `./start-comfyui.ps1` (`--lowvram`).

---

## How to Produce a New Animated Video (Agent Execution Protocol)

When the user asks to create a new video (e.g. *"Buatkan animasi 3D tentang ..."*):

1. **Create a new project folder** by copying `projects/_template/` -> `projects/<NN>_<slug>/` (with `01_script_audio/`, `02_storyboard_animatic/`, `03_characters_assets/`, `04_animation_render/`, `05_exports/`).
2. **Phase 1 — Script & Voiceover [APPROVAL 1]:**
   - Use `.agents/skills/storytelling-skills/` (*Attention Trap*: Stakes, Big Question, Head Fake, Re-Hook) + `.agents/skills/humanizer/`.
   - Get user `ACC` on script, generate/record voiceover (`voiceover_v1_master.wav`), align word timestamps (`captions.json`).
3. **Phase 2 — Style Choice & 3D/2D Storyboard + Draft Animatic [APPROVAL 2]:**
   - Always ask/suggest **3–4 visual styles** (using `.agents/skills/lemo-opuscar/opuscar_styles_index.md` if user hasn't chosen one).
   - Build the procedural 3D (`threejs-scene` / `exploded-view` / `frame-capture`) or 2D (`fframes-video`) timeline, sync `vendor/three/` via `python scripts/sync_three_vendor.py`, render all shot keyframes + contact sheet, **inspect every frame visually**, and render a fast draft animatic MP4 (`540x960 @ 24fps`) with audio.
   - Wait for user `ACC` (fix every visual feedback rigorously!).
4. **Phase 4 — Final Production Render & Mastering [APPROVAL 4]:**
   - Synthesize scene-synced custom SFX + music bed ducked under VO, add channel outro (`assets/audio/outro_*.wav` if present), and 2-pass `loudnorm` to **`-14.0 LUFS` / `≤ -1.0 dBTP`**.
   - Render **`1080x1920 @ 30fps`** final MP4 (`H.264 High`, `yuv420p`, `bt709`, `+faststart`, `AAC 48 kHz stereo`).
   - Run `ffprobe`, `ebur128`, and extract + visually inspect `05_exports/final_contact_sheet.png` before delivering!
