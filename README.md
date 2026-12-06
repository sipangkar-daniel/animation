# AI Animation Studio (`sipangkar-daniel/animation`)

Studio produksi **video animasi edukasi / explainer 2D & 3D (`9:16` vertical `1080x1920 @ 30fps`)** yang dirancang khusus agar bisa dioperasikan langsung oleh **AI Coding Agent** (Antigravity, Claude Code, Cursor, Codex, Windsurf, dll.) dari penulisan naskah, pembuatan *voiceover*, *storyboard* 3D/2D, *SFX* prosedural, hingga render MP4 final bermaster **`-14.0 LUFS`**.

---

## Cara Cepat: Clone & Suruh AI Agent Setup Otomatis

### 1. Clone Repository
```bash
git clone https://github.com/sipangkar-daniel/animation.git
cd animation
```

### 2. Buka Folder di AI Agent Kamu, Lalu Paste Prompt Setup Ini
Salin prompt berikut dan kirimkan ke AI Agent kamu agar ia otomatis mengecek mesinmu dan menginstal semua kebutuhan inti secara portabel di dalam folder repo:

```text
Baca file AGENTS.md, AGENT_SETUP.md, dan PIPELINE.md di repository ini.
Jalankan `env.ps1` (Windows) atau `env.sh` (macOS/Linux), lalu jalankan `python scripts/check_studio.py` untuk memeriksa kondisi sistem saya (OS, disk, GPU, FFmpeg, Node, Python, Playwright).
Tolong lakukan setup otomatis Tier 1 (Core 3D WebGL2 Three.js, Playwright + Chromium, Pillow, FFmpeg, dan `python scripts/sync_three_vendor.py`) secara portabel di dalam folder repository ini tanpa mengotori sistem global, lalu verifikasi ulang dengan `python scripts/check_studio.py` sampai `Tier 1 Ready: YES`. Jika OS/GPU saya mendukung dan saya butuh Tier 2/3 (fframes / voice cloning lokal), tanyakan dulu sebelum mengunduh model besar.
```

### 3. Langsung Suruh AI Agent Membuat Video Animasi Pertamamu
Setelah setup `Tier 1 Ready: YES`, cukup kirim prompt seperti ini ke AI Agent kamu:

```text
Ikuti workflow 4 Fase & 4 Gerbang Approval di AGENTS.md dan PIPELINE.md.
Buatkan proyek animasi baru di `projects/` (salin dari `projects/_template/`) tentang topik: "<ISI TOPIK VIDEO KAMU, misal: Bagaimana Cara Kerja Kapal Selam Menyelam dan Mengapung?>".
Mulai dari Fase 1 (naskah + audio/TTS + caption timing), tawarkan 3-4 pilihan gaya visual 3D/2D sebelum membuat storyboard, tampilkan contact sheet tiap frame untuk saya cek, dan tunggu `ACC` dari saya di setiap gerbang sebelum lanjut ke render final `1080x1920 @ 30fps` dengan SFX + mastering `-14.0 LUFS`.
```

---

## Template Proyek Standar (`projects/_template/`)

Setiap proyek animasi baru cukup menyalin [`projects/_template/`](projects/_template) ke `projects/<NN>_<nama_proyek>/`:

| Folder | Isi Standar per Fase |
|---|---|
| `01_script_audio/` | Naskah (*Attention Trap*), `voice_lines.json`, audio narasi/TTS, & timestamp caption |
| `02_storyboard_animatic/` | Shot list (`shots.json`), contact sheet storyboard, & draft animatic MP4 |
| `03_characters_assets/` | Desain karakter, properti, dan aset visual 3D/2D |
| `04_animation_render/` | Source scene 3D (`Three.js`) atau 2D GPU (`fframes`), serta skrip sintesis SFX |
| `05_exports/` | Render final `1080x1920 @ 30fps` bermaster `-14.0 LUFS` & contact sheet QA |

*(Proyek pribadi Anda di dalam `projects/` otomatis diabaikan oleh `.gitignore` agar repository tetap bersih.)*

---

## Arsitektur & Fitur Studio

### 3 Tier Mesin Produksi
1. **Tier 1 — Core 3D & Audio Mastering (Cepat, lintas Windows/macOS/Linux, bisa tanpa GPU RTX):**
   - `Three.js r169` WebGL2 prosedural (PBR materials, multi-octave fBm textures + bump maps, shadow maps, *Tilt-Shift DOF*, *Exploded View*, X-Ray *cutaway*).
   - Perekaman MP4 *frame-exact* berbasis *virtual clock* (`Playwright` + `FFmpeg` -> `1080x1920 @ 30/60fps`).
   - Sintesis *SFX* & *music bed* prosedural sinkron *beat-by-beat*, *sidechain ducking* di bawah narasi, dan *2-pass EBU R128 loudness mastering* (`-14.0 LUFS`).
2. **Tier 2 — 2D Vector GPU (`fframes` Rust/Skia Vulkan) + CAD (`forma`) + `yt-dlp`:**
   - Render SVG/motion graphics kecepatan tinggi berbasis GPU + mesin CAD poligonal `.glb`.
3. **Tier 3 — AI Voice Cloning & Generative Video Lokal (Opsional, NVIDIA 6 GB+ VRAM):**
   - `qwen3-tts-mcp` / `voicestudio` (*zero-shot voice cloning*), `faster-whisper` (*word-level caption alignment*), `ComfyUI` + `Wan2.2`, `whiteboard-animation-vi`.

### 21 Agent Skills Terpasang (`.agents/skills/`)
- **Cerita & Naskah:** `storytelling-skills`, `humanizer`, `grill-me`
- **Sinematografi & Referensi Gaya:** `shot-director`, `still-to-film`, `motion-graphics-vocabulary`, `lemo-opuscar`
- **3D, CAD & Capture WebGL:** `threejs-scene`, `exploded-view`, `render-reel`, `scroll-film`, `cursor-rig`, `alpha-cutout`, `motion-assets`, `frame-capture`, `site-check`, `forma`
- **2D Engine, Suara & Utilitas:** `fframes-video`, `qwen3-tts`, `scrapling`, `cli-anything`

---

## Struktur Direktori

```text
animation/
├── AGENTS.md                 # Instruksi utama otomatis untuk AI Agent
├── AGENT_SETUP.md            # Runbook setup Tier 1/2/3 & workflow video pertama
├── PIPELINE.md               # Standar 4 Fase & 4 Gerbang Approval studio
├── env.ps1 / env.sh          # Aktivator portable PATH & cache agar tetap di dalam folder repo
├── start-*.ps1               # Launcher opsional ComfyUI, Qwen3-TTS, VoiceStudio
├── scripts/
│   ├── check_studio.py       # Audit otomatis kesiapan tool, OS, GPU, dan disk
│   └── sync_three_vendor.py  # Install three@0.169.0 & sinkronkan ke project 3D offline
├── .agents/skills/           # 21 skill terkurasi untuk AI coding agents
├── assets/audio/             # Tempat menaruh sampel suara narrator & outro pribadi (gitignored)
└── projects/_template/       # Template struktur 5-folder untuk proyek animasi baru
```
