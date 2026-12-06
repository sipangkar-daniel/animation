# Animated Video Production Pipeline — Studio Reference

Workspace root: `D:\Project\animation`

## 1. Aktivasi Lingkungan Portable (Wajib di Setiap Terminal Baru)

Jalankan perintah berikut di PowerShell sebelum menjalankan tool CLI apa pun:

```powershell
. D:\Project\animation\env.ps1
```

Script `env.ps1` menambahkan `.bin\` dan `.npm-global\` ke `PATH` sesi PowerShell, serta mengarahkan seluruh folder temporary & cache (`TEMP`, `TMP`, `UV_*`, `PIP_CACHE_DIR`, `NPM_CONFIG_CACHE`, `PNPM_*`, `HF_HOME`, `TORCH_HOME`, `CARGO_TARGET_DIR`) ke Drive `D:\Project\animation\.cache\`.

---

## 2. Kebijakan Proteksi Drive C

- **Drive C hampir penuh (~0.94 GB bebas)**, sedangkan **Drive D memiliki ~58 GB bebas**.
- **Aturan keras:** Jangan pernah menginstal via `winget`, `scoop`, atau membiarkan cache `pip`/`uv`/`npm`/`huggingface`/`torch`/`cargo` menulis ke `C:\Users\...`.
- Seluruh binary, repository, virtual environment (`.venv`), dan model bobot AI **wajib** disimpan di dalam `D:\Project\animation\`.

---

## 3. Struktur Folder Studio

```text
D:\Project\animation\
├── env.ps1                        # Aktivator PATH & seluruh cache ke Drive D
├── PIPELINE.md                    # Dokumen referensi utama studio ini
├── .bin\                          # Portable binaries: uv, uvx, yt-dlp, ffmpeg, ffprobe, ffplay
├── .npm-global\                   # Global npm portable: pnpm
├── .cache\                        # Redirected tmp, uv, pip, npm, pnpm, hf, torch, cargo-target
├── .agents\skills\                # Antigravity workspace skills (auto-discovered)
├── tools\repos\                   # Source repositories yang di-clone (--depth 1)
└── projects\
    └── _template\                 # Template standar per proyek animasi
        ├── 01_script_audio\       # Naskah, dialogue sheet, voice clone & TTS WAV
        ├── 02_storyboard_animatic\ # Referensi, shot list, storyboard, animatic MP4
        ├── 03_characters_assets\  # Character sheet, mesh 3D/forma, rig, props
        ├── 04_animation_render\   # Scene 2D/3D/AI, fframes, ComfyUI output
        └── 05_exports\            # Render final MP4 & master audio mix
```

---

## 4. Checklist Status 15 Tools

### Layer A — Agent Skills & Director Logic (Terpasang)
- [x] `grill-me` (`.agents/skills/grill-me`) — Wawancara & uji konsep di setiap gerbang Approval 1–4
- [x] `storytelling-skills` (`.agents/skills/storytelling-skills`) — Framework *The Attention Trap* (Stakes, Big Question, Head Fake, Re-Hook)
- [x] `humanizer` (`.agents/skills/humanizer`) — Menghaluskan naskah & dialog agar alami
- [x] `cinematic-skills` (`.agents/skills/shot-director`, `.agents/skills/still-to-film`) — Bahasa kamera, framing, lighting, dan transisi
- [x] `open-3d-skills` (`.agents/skills/threejs-scene`, `alpha-cutout`, `cursor-rig`, `exploded-view`, `frame-capture`, `motion-assets`, `render-reel`, `scroll-film`, `site-check`) — Produksi 3D/animasi berbasis Three.js & browser capture 60fps

### Layer B — CLI, Engine Rust & 2D Engine (Terpasang)
- [x] `yt-dlp` (`.bin/yt-dlp.exe`) — Unduh referensi footage & audio (`yt-dlp <url>`)
- [x] `scrapling` (`D4Vinci/Scrapling`, `tools/scrapling/.venv`, `.bin/scrapling.cmd`, `.agents/skills/scrapling`) — Adaptive web scraper + browser stealth (`scrapling --help`, `scrapling-mcp`)
- [x] `CLI-Anything` (`HKUDS/CLI-Anything`, `.bin/cli-hub.exe`, `.agents/skills/cli-anything`) — Otomatisasi pengoperasian aplikasi & CLI (`cli-hub --help`, `cli-hub install <name>`)
- [x] `forma` (`wrong-nebula/forma`, `.bin/forma.exe`, `.bin/forma-mcp.exe`, `.agents/skills/forma`) — Modeling 3D polyhedral pure-Rust + MCP server (`forma eval --out out.glb`, `forma-mcp`)
- [x] `fframes` (`dmtrKovalenko/fframes`, `.bin/cargo-fframes.exe`, `.agents/skills/fframes-video`) — Rendering motion graphics 2D berbasis Rust/Skia/FFmpeg (`cargo-fframes new <project>`)
- [x] `whiteboard-animation-vi` (`letuandat131/whiteboard-animation-vi`, `tools/repos/whiteboard-animation-vi/.venv`) — Animasi 2D whiteboard dengan PyTorch CUDA + `PyNvVideoCodec` NVENC (`D:\Project\animation\tools\repos\whiteboard-animation-vi\start.ps1`, opsional unduh model segmentasi via `.\.venv\Scripts\python.exe scripts\download_model.py`)

### Layer C — AI Generative & Voice Studio (Terpasang — 100% Lokal RTX 3050 6 GB)
- [x] `qwen3-tts-mcp` (`arifsoul/qwen3-tts-mcp`, `tools/repos/qwen3-tts-mcp/.venv`, `.agents/skills/qwen3-tts`) — TTS Bahasa Indonesia & voice cloning 0.6B (`D:\Project\animation\start-qwen3-tts.ps1`, endpoint `127.0.0.1:8000`)
- [x] `voicestudio` (`debpalash/voicestudio`, `tools/repos/voicestudio/.venv`) — Studio pengolahan suara, dubbing & TTS lokal (`D:\Project\animation\start-voicestudio.ps1`, CLI `voicestudio` / `omnivoice-infer`)
- [x] `ComfyUI` (`Comfy-Org/ComfyUI`, `tools/repos/ComfyUI/.venv`) — Workflow node-based gambar-ke-video `--lowvram` + `ComfyUI-Manager`, `ComfyUI-GGUF`, `ComfyUI-WanVideoWrapper` (`D:\Project\animation\start-comfyui.ps1`, UI `127.0.0.1:8188`)
- [x] `Wan2.2` (`Wan-Video/Wan2.2`, dijalankan via `ComfyUI` + GGUF/TI2V-5B untuk 6 GB VRAM) — Jalankan `D:\Project\animation\tools\download-wan22-6gb.ps1` saat siap mengunduh bobot model lokal (~9–10 GB)

---

## 5. Ringkasan 4 Fase Pipeline & 4 Gerbang Approval

1. **Fase 1 — Ideasi & Audio:** `grill-me` + `storytelling-skills` + `humanizer` → `qwen3-tts-mcp` + `voicestudio` → **[APPROVAL 1: NASKAH & AUDIO]**
2. **Fase 2 — Visualisasi Awal:** `scrapling` + `yt-dlp` + `cinematic-skills` + `fframes`/FFmpeg (Animatic) → **[APPROVAL 2: STORYBOARD]**
3. **Fase 3 — Karakter & Aset:** `ComfyUI` + `Wan2.2` / `wrong-nebula/forma` + `CLI-Anything` → **[APPROVAL 3: KARAKTER STATIS]**
4. **Fase 4 — Produksi & Penyatuan:** `whiteboard-animation-vi` / `open-3d-skills` / `Wan2.2`+`ComfyUI` + `cinematic-skills` → `fframes` + FFmpeg + `CLI-Anything` → **[APPROVAL 4: FINAL VIDEO]**

---

## 6. Aturan Audio & Outro Wajib (Signature Channel)

- **Base suara narator standar (Voice Cloning):**
  - Klip siap pakai 12 detik: `D:\Project\animation\assets\audio\voice_base_saydudu_12s.wav` + transkrip `D:\Project\animation\assets\audio\voice_base_saydudu_transcript.txt`
  - Berkas asli mentah: `D:\Project\animation\assets\audio\voice_base_saydudu_raw.mpeg`
- **Aset outro standar:** `D:\Project\animation\assets\audio\outro_keprok_atuh.wav` (`48 kHz` stereo, ternormalisasi `-14 LUFS`; sumber asli: `outro_keprok_atuh_raw.mp3`).
- **Aturan outro:** Di **setiap akhir video** (tepat setelah kalimat penutup *voiceover* selesai + jeda napas `~0.15s–0.20s`), wajib tambahkan *outro stinger* audio `"Keprok atuh!"` + suara tepuk tangan audiens beserta animasi penutup visual yang selaras (mis. penonton bertepuk tangan dan tipografi kinetik `"KEPROK ATUH!"`).
