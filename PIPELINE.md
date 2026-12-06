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
├── AGENTS.md                      # Instruksi cepat agent & default studio permanen
├── STUDIO_BRAIN.md                # Memori permanen kualitas & aturan anti-revisi berulang
├── PIPELINE.md                    # Dokumen referensi utama studio ini
├── studio_core\                   # Engine terpusat (shared web host, Three.js, TTS, Whisper, SFX, NVENC render)
│   ├── config.json
│   ├── server_util.py
│   ├── generate_vo.py
│   ├── build_captions.py
│   ├── capture_keyframes.py
│   ├── make_final_audio.py
│   ├── render_final.py
│   └── web\                       # Host HTML/JS/Post-processing bersama (Smart DOF bypass)
├── .bin\                          # Portable binaries: uv, uvx, yt-dlp, ffmpeg, ffprobe, ffplay
├── .npm-global\                   # Global npm portable: pnpm
├── .cache\                        # Redirected tmp, uv, pip, npm, pnpm, hf, torch, cargo-target
├── .agents\skills\                # Antigravity workspace skills (auto-discovered)
├── tools\repos\                   # Source repositories yang di-clone (--depth 1)
└── projects\
    └── <id_proyek>\               # Cukup 3 file unik: project.json, scene/world.js, scene/timeline.js
        ├── project.json
        ├── scene\                 # world.js + timeline.js
        ├── 01_script_audio\       # Output TTS WAV & audio_lock_timestamps.json
        ├── 02_storyboard_animatic\ # Keyframe 1080p & storyboard_3d_contact_sheet.png
        ├── 04_audio\              # sfx_bed.wav & final_master_audio_48k.wav (-14 LUFS)
        └── 05_exports\            # Render final MP4 (1x) & final_contact_sheet.png
```

---

## 4. Checklist Status 15 Tools

### Layer A — Agent Skills & Director Logic (Terpasang)
- [x] `grill-me` (`.agents/skills/grill-me`) — Wawancara & uji konsep
- [x] `storytelling-skills` (`.agents/skills/storytelling-skills`) — Framework *The Attention Trap* (Stakes, Big Question, Head Fake, Re-Hook)
- [x] `humanizer` (`.agents/skills/humanizer`) — Menghaluskan naskah & dialog agar alami
- [x] `cinematic-skills` (`.agents/skills/shot-director`, `.agents/skills/still-to-film`) — Bahasa kamera, framing, lighting, dan transisi
- [x] `open-3d-skills` (`.agents/skills/threejs-scene`, `alpha-cutout`, `cursor-rig`, `exploded-view`, `frame-capture`, `motion-assets`, `render-reel`, `scroll-film`, `site-check`) — Produksi 3D/animasi berbasis Three.js & browser capture

### Layer B — CLI, Engine Rust & 2D Engine (Terpasang)
- [x] `yt-dlp` (`.bin/yt-dlp.exe`) — Unduh referensi footage & audio (`yt-dlp <url>`)
- [x] `scrapling` (`D4Vinci/Scrapling`, `tools/scrapling/.venv`, `.bin/scrapling.cmd`, `.agents/skills/scrapling`) — Adaptive web scraper + browser stealth
- [x] `CLI-Anything` (`HKUDS/CLI-Anything`, `.bin/cli-hub.exe`, `.agents/skills/cli-anything`) — Otomatisasi pengoperasian aplikasi & CLI
- [x] `forma` (`wrong-nebula/forma`, `.bin/forma.exe`, `.bin/forma-mcp.exe`, `.agents/skills/forma`) — Modeling 3D polyhedral pure-Rust + MCP server
- [x] `fframes` (`dmtrKovalenko/fframes`, `.bin/cargo-fframes.exe`, `.agents/skills/fframes-video`) — Rendering motion graphics 2D berbasis Rust/Skia/FFmpeg
- [x] `whiteboard-animation-vi` (`letuandat131/whiteboard-animation-vi`, `tools/repos/whiteboard-animation-vi/.venv`) — Animasi 2D whiteboard CUDA + NVENC

### Layer C — AI Generative & Voice Studio (Terpasang — 100% Lokal RTX 3050 6 GB)
- [x] `qwen3-tts-mcp` (`arifsoul/qwen3-tts-mcp`, `tools/repos/qwen3-tts-mcp/.venv`, `.agents/skills/qwen3-tts`) — TTS Bahasa Indonesia & voice cloning 0.6B
- [x] `voicestudio` (`debpalash/voicestudio`, `tools/repos/voicestudio/.venv`) — Studio pengolahan suara, dubbing & TTS lokal (`k2-fsa/OmniVoice`)
- [x] `ComfyUI` (`Comfy-Org/ComfyUI`, `tools/repos/ComfyUI/.venv`) — Workflow node-based gambar-ke-video `--lowvram`
- [x] `Wan2.2` (`Wan-Video/Wan2.2`, dijalankan via `ComfyUI` + GGUF/TI2V-5B untuk 6 GB VRAM)

---

## 5. Fast Studio Pipeline (2 Gerbang ACC, Tanpa Double Render MP4)

- **Aturan Pemilihan Topik Otomatis:** Jika pengguna tidak memberikan topik spesifik, pilih ide segar (yang belum ada di `projects/`) dari **5 Niche Utama** di `AGENTS.md` (*Everyday Hidden Mechanics*, *Extreme Engineering*, *Engineering Disasters & True Stories*, *Local-Relatable Engineering*, atau *Extreme Physics / What-If*).

1. **ACC 1 — Naskah & Pilihan Style (Teks Saja):**
   - Riset cepat topik → tulis naskah 6 segmen (*Attention Trap*, bebas kotak teks bantu, bebas AI cliché) + usulkan 3–4 opsi *visual style* (jika user belum memilih).
   - **Gerbang ACC 1:** User menyetujui naskah & memilih style (belum render suara).
2. **ACC 2 — Audio VO & Storyboard 14 Keyframe (`studio_core`):**
   - Tulis hanya 3 file unik proyek: `project.json`, `scene/world.js`, `scene/timeline.js`.
   - Jalankan `studio_core/generate_vo.py`, `studio_core/build_captions.py`, dan `studio_core/capture_keyframes.py` (`1080x1920`, `~8s`).
   - Lakukan **Self-Audit Pre-ACC-2** terhadap `storyboard_3d_contact_sheet.png` menggunakan checklist 10 poin di [`STUDIO_BRAIN.md`](./STUDIO_BRAIN.md) sebelum mengirim ke user (perbaiki & re-capture jika ada temuan).
   - **Gerbang ACC 2:** User meninjau audio VO + `storyboard_3d_contact_sheet.png` (revisi visual hanya re-capture keyframe `~8s`; **tidak render draft animatic MP4** kecuali diminta).
3. **Produksi Final — Render MP4 1x (`studio_core`):**
   - Jalankan `studio_core/make_final_audio.py` (SFX prosedural + mastering `-14.0 LUFS`) dan `studio_core/render_final.py` (`1080x1920 @ 30fps`, `h264_nvenc` + JPEG pipe + auto `final_contact_sheet.png` + `ffprobe`/`ebur128`) → **Video Final Selesai**.

---

## 6. Aturan Audio & Outro Wajib (Signature Channel)

- **Base suara narator standar (Voice Cloning):**
  - Klip siap pakai 12 detik: `D:\Project\animation\assets\audio\voice_base_saydudu_12s.wav` + transkrip `D:\Project\animation\assets\audio\voice_base_saydudu_transcript.txt`
  - Berkas asli mentah: `D:\Project\animation\assets\audio\voice_base_saydudu_raw.mpeg`
- **Aset outro standar:** `D:\Project\animation\assets\audio\outro_keprok_atuh.wav` (`48 kHz` stereo, ternormalisasi `-14 LUFS`; sumber asli: `outro_keprok_atuh_raw.mp3`).
- **Aturan outro:** Di **setiap akhir video** (tepat setelah kalimat penutup *voiceover* selesai + jeda napas `~0.15s–0.20s`), wajib tambahkan *outro stinger* audio `"Keprok atuh!"` + suara tepuk tangan audiens beserta animasi penutup visual yang selaras (mis. penonton bertepuk tangan dan tipografi kinetik `"KEPROK ATUH!"`).
