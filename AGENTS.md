# Studio Animation AI Agent Instructions (`AGENTS.md`)

Welcome! This workspace is a portable **AI-Assisted 2D/3D Animated Video Production Studio** centered around [`studio_core/`](./studio_core/README.md) (`Three.js` 3D, `fframes` Rust/Skia 2D, `forma` CAD, procedural SFX, and `-14.0 LUFS` audio mastering).

## Locked Studio Defaults (Do Not Re-Ask or Re-Discover)
- **Format & Timing:** `9:16` vertical (`1080x1920 @ 30 fps`), target VO `~75–85s` + `0.18s` breath pause + mandatory `outro_keprok_atuh.wav` (`5.56s`).
- **Narrator Voice & Outro:** Clone `assets/audio/voice_base_saydudu_12s.wav` (`assets/audio/voice_base_saydudu_transcript.txt`) via local `k2-fsa/OmniVoice` at `speed=1.06`. Always append `assets/audio/outro_keprok_atuh.wav` + kinetic `"KEPROK ATUH!"` closing visual.
- **Visual Hygiene:** Box-free word-highlight captions in the `9:16` safe zone (`bottom: 18.5%`). **Zero floating helper text boxes/pills** (`no_helper_text_boxes: true`). Let 3D geometry, cutaways, and lighting explain visually.
- **Portable Environment & Paths (Windows):**
  - Always activate `. .\env.ps1` (Drive C has `<1 GB` free; all caches stay on Drive D).
  - Offline HuggingFace models cached: always set `$env:HF_HUB_OFFLINE = '1'` for VO & Whisper.
  - Python VO/Whisper venv: `D:\Project\animation\tools\repos\voicestudio\.venv\Scripts\python.exe`
  - Python Playwright/Render/Audio: `C:\Users\Daniel Sipangkar\AppData\Local\Programs\Python\Python312\python.exe`
- **Token-Saving Rule:** Do NOT re-read long `SKILL.md` files (`humanizer`, `shot-director`, `threejs-scene`) or inspect old project directories on routine video requests. Only read a specific skill (`forma`, `fframes-video`, `lemo-opuscar`) when that specialized tool is explicitly needed.

## Studio Quality Brain (Zero-Repeat Revision Rules)
Always obey [`STUDIO_BRAIN.md`](./STUDIO_BRAIN.md) (10 rules distilled from Projects `#01`–`#10`) before coding any scene and before presenting ACC 2:
- **Narrative & Science Sync (R1–R2):** Include concrete scientific mechanics in every script; render full moving animation where every shot literally matches the spoken setting, action, and props.
- **Zero Clutter (R3):** Never add floating helper text boxes, top header banners, or `#status-pill` overlays. Only box-free bottom captions, real diegetic markings on physical objects, and the `"KEPROK ATUH!"` outro are allowed.
- **Semi-Realistic PBR Craft & Joined Anatomy (R4–R5):** Use `RoomEnvironment` IBL + architectural textures + solid opaque buildings (no accidental transparency or harsh specular glare). Give characters sculpted faces/hair, seamless joined arms, textured clothing, waist-high props (`~0.95m` rails), and organic soil/terrain textures.
- **Living Backgrounds & Clear Close-Ups (R6–R7):** Never leave exterior shots in an empty void (populate skyline, houses, parks, trees, roads, non-overlapping cars, clouds). Stage mechanical close-ups inside recognizable physical context with familiar human-scale cues (e.g., analog dials, visible cabin floor/legs, machine room floor) instead of floating abstract shapes in darkness.
- **Grounded Physics & `9:16` Framing (R8–R9):** Seat land/water objects flush on `y=0` with shadows or foam collars; for underwater splits use bright daytime sky above `y=0`, luminous foam meniscus at `y=0`, and caustics strictly below `y=0`; account for narrow `9:16` horizontal FOV.
- **Prefabs First (`studio_core/web/`):** Import characters, IK, lighting/skies, and camera/audit helpers from `/prefabs_human.js`, `/prefabs_env.js`, and `/camera_rig.js` instead of rewriting them per project; implement optional `world.getAuditSpec(t)` when using close-up IK or `y=0` props.
- **Anti-Looping Self-Audit & Learning Rule:** Run `capture_keyframes.py`, check its numeric `AUDIT WARN` stdout first, and inspect **only** `storyboard_3d_contact_sheet.png` + `hero_closeup_sheet.png` (2x2 detail sheet) with `read_file`—do **not** load 5+ full-res frames individually. Use `--shots S01,S04` for fast partial re-capture (`~2s`), **hard-cap self-audit fixes at max 2 passes** before presenting ACC 2, and update `STUDIO_BRAIN.md` **at most once at project completion** (never mid-loop; keep `< 120` lines).

## Default Fallback Niches (When User Has No Topic)
If the user asks to create a video without providing a specific topic, pick a fresh high-retention topic (not already produced under `projects/`) from one of these 5 core niches:
1. **Rahasia Benda Sehari-hari & Ketakutan Umum** (*Everyday Hidden Mechanics* — elevator safety brakes, airplane vacuum toilets, escalators, ABS brakes, pin-tumbler locks)
2. **Rekayasa Ekstrem & Mesin Aneh Nyata** (*Extreme Engineering* — heavy-lift semi-submersible ships like MV Blue Marlin, TBM tunnel borers, icebreakers, water bridges)
3. **Kisah Nyata Kegagalan Teknik & Misteri Sejarah** (*Engineering Disasters & True Stories* — U-1206 submarine toilet incident, Tacoma Narrows bridge resonance, airplane doors at altitude)
4. **Infrastruktur & Sains Dekat dengan Penonton Indonesia** (*Local-Relatable Engineering* — undersea internet cables, skyscraper tuned mass dampers, sea bridges, hydroelectric dams)
5. **Simulasi Fisika Ekstrem & Skenario "Bagaimana Jika..."** (*Extreme Physics / What-If* — deep-sea implosion, coin dropped from a skyscraper, quicksand physics)

## Protokol Checkpoint & Lanjut Sesi (Anti-Token Habis)
- **Mulai / Lanjutkan Sesi (Aturan Ketat: Baca Checkpoint Saja):**
  - Jika user mengetik **"lanjutkan proyek"**, **"lanjutkan proyek `<id>`"**, atau melampirkan path `CHECKPOINT*.md`: jalankan **hanya** `C:\Users\Daniel Sipangkar\AppData\Local\Programs\Python\Python312\python.exe studio_core/checkpoint.py show --latest` (atau `show projects/<id>/CHECKPOINT.md`).
  - **DILARANG** membaca file lain di folder proyek, skrip lama, transkrip, `STUDIO_BRAIN.md`, atau `SKILL.md` saat melanjutkan. Buka file spesifik (misal `scene/world.js`) **hanya** jika langkah `next` memang meminta mengedit file itu; pakai `--key naskah` / `--vo` hanya jika isi naskah dibutuhkan.
  - Jangan menanyakan ulang keputusan yang sudah tercatat di checkpoint; langsung eksekusi `next`.
- **Protokol Simpan Checkpoint (Wajib & Berkala):**
  - Lokasi standar: `projects/<id>/CHECKPOINT.md` (otomatis memperbarui penunjuk `projects/.latest_checkpoint`).
  - Ubah checkpoint **hanya** lewat `C:\Users\Daniel Sipangkar\AppData\Local\Programs\Python\Python312\python.exe studio_core/checkpoint.py save projects/<id>/CHECKPOINT.md <patch.json>` (berisi bagian yang berubah saja; revisi adegan pakai `{"ubah_adegan": {"3": {"vo": "..."}}}`; simpan file patch sementara di folder scratch atau hapus setelah dipakai agar folder proyek tetap bersih).
  - **Titik wajib simpan:**
    - Sebelum mengirim jawaban **ACC 1** (`tahap: 1`, `sub_tahap: "1b_acc1_ready"`).
    - Di tengah tahap panjang agar progres aman jika token habis: setelah VO + captions (`2a_vo_captions`), setelah `scene/world.js` & `timeline.js` ditulis (`2b_scene_built`), sebelum mengirim **ACC 2** (`tahap: 2`, `sub_tahap: "2d_acc2_ready"`), dan setelah `make_final_audio.py` (`3a_final_audio`).
    - Sebelum mengirim jawaban **Final Production** (`tahap: 3`, `sub_tahap: "3b_final_mp4"`).
  - Setiap patch penutup tahap wajib mengisi minimal `project_id`, `tahap`, `sub_tahap`, `next` (1 kalimat konkret), `files`, dan `status_acc` jika di gerbang ACC.
- **Pola Chat & Penutup Tahap:**
  - Tetap lanjut di chat yang sama seperti biasa (tidak wajib pindah chat tiap tahap).
  - Setiap selesai **ACC 1**, **ACC 2**, atau **Final** (setelah checkpoint disimpan), tutup jawaban dengan pengingat singkat:
    `> **Checkpoint tersimpan:** \`projects/<id>/CHECKPOINT.md\` (Tahap X/3). Jika token habis atau ingin lanjut di chat baru, cukup ketik **lanjutkan proyek**.`

## Fast Studio Pipeline (2-Gate ACC, Zero Double MP4 Render)
1. **ACC 1 — Naskah & Pilihan Style (Pratinjau WYSIWYG dari Engine Asli, Sebelum Rendering Video/VO):**
   - Given a topic, perform brief fact verification, write an *Attention Trap* 6-segment VO script (natural Bahasa Indonesia, no em/en dashes or AI clichés), and—unless the user already specified a visual style—propose **3–4 Visual Style options** using our real `studio_core` presets (`semi_realistic_pbr`, `color_coded_mechanism`, `stylized_diorama`, `blueprint_cutaway` in `studio_core/web/style_presets.js`).
   - **Aturan Wajib WYSIWYG:** DILARANG menggunakan `image-generator` AI eksternal sebagai contoh style karena hasilnya tidak sesuai dengan render nyata Three.js / `fframes`. Selalu render contoh visual lewat engine studio asli (`studio_core/render_style_previews.py --showcase` atau `--project`) dan tampilkan ke user di `style_options_preview.md` agar pratinjau ACC 1 **100% konsisten** dengan *storyboard* ACC 2 dan MP4 final.
   - Simpan checkpoint ACC 1 (`tahap: 1`, `sub_tahap: "1b_acc1_ready"`) sebelum mengirim respons. **Stop for ACC 1.** Do NOT generate TTS audio yet.
2. **ACC 2 — Audio VO + Storyboard Contact Sheet (`studio_core`):**
   - Create `projects/<id>/` with **only 3 unique files** (`project.json`, `scene/world.js`, `scene/timeline.js`), importing shared `/prefabs_human.js`, `/prefabs_env.js`, `/camera_rig.js`.
   - Run `studio_core/generate_vo.py` → `studio_core/build_captions.py` (simpan sub-checkpoint `2a_vo_captions`) → tulis `scene/world.js` & `timeline.js` (simpan sub-checkpoint `2b_scene_built`) → `studio_core/capture_keyframes.py` (`~8s`).
   - Check stdout `Audit summary`, then inspect **only** `02_storyboard_animatic/storyboard_3d_contact_sheet.png` and `02_storyboard_animatic/hero_closeup_sheet.png` with `read_file` against [`STUDIO_BRAIN.md`](./STUDIO_BRAIN.md) §3. Fix & partial re-capture (`--shots ...`) **at most 2 passes** before presenting ACC 2.
   - Simpan checkpoint ACC 2 (`tahap: 2`, `sub_tahap: "2d_acc2_ready"`) sebelum mengirim respons. **Stop for ACC 2.** Do **NOT** render a draft MP4 animatic unless the user explicitly asks for one. Any visual revision only re-captures targeted shots (`--shots ...`).
3. **Final Production — Single Master MP4 Render (`studio_core`):**
   - Run `studio_core/make_final_audio.py` (procedural SFX + `-14.0 LUFS` mastering; simpan sub-checkpoint `3a_final_audio`) and `studio_core/render_final.py` (`1080x1920 @ 30fps`, `h264_nvenc` + JPEG pipe + auto `05_exports/final_contact_sheet.png` + `ffprobe`/`ebur128`).
   - Inspect `05_exports/final_contact_sheet.png` with `read_file`, verify all reported metrics directly from tool output, simpan checkpoint akhir (`tahap: 3`, `sub_tahap: "3b_final_mp4"`), and deliver the final MP4.
