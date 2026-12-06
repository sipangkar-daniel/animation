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
- **Mandatory Pre-ACC-2 Self-Audit & Learning Loop:** Visually verify `storyboard_3d_contact_sheet.png` against `STUDIO_BRAIN.md` §3 before asking the user for ACC 2—fix and re-capture (`~8s`) if any rule fails. Whenever the user gives a new recurring revision, append it to `STUDIO_BRAIN.md`.

## Default Fallback Niches (When User Has No Topic)
If the user asks to create a video without providing a specific topic, pick a fresh high-retention topic (not already produced under `projects/`) from one of these 5 core niches:
1. **Rahasia Benda Sehari-hari & Ketakutan Umum** (*Everyday Hidden Mechanics* — elevator safety brakes, airplane vacuum toilets, escalators, ABS brakes, pin-tumbler locks)
2. **Rekayasa Ekstrem & Mesin Aneh Nyata** (*Extreme Engineering* — heavy-lift semi-submersible ships like MV Blue Marlin, TBM tunnel borers, icebreakers, water bridges)
3. **Kisah Nyata Kegagalan Teknik & Misteri Sejarah** (*Engineering Disasters & True Stories* — U-1206 submarine toilet incident, Tacoma Narrows bridge resonance, airplane doors at altitude)
4. **Infrastruktur & Sains Dekat dengan Penonton Indonesia** (*Local-Relatable Engineering* — undersea internet cables, skyscraper tuned mass dampers, sea bridges, hydroelectric dams)
5. **Simulasi Fisika Ekstrem & Skenario "Bagaimana Jika..."** (*Extreme Physics / What-If* — deep-sea implosion, coin dropped from a skyscraper, quicksand physics)

## Fast Studio Pipeline (2-Gate ACC, Zero Double MP4 Render)
1. **ACC 1 — Naskah & Pilihan Style (Text-Only, Before Any Rendering):**
   - Given a topic, perform brief fact verification, write an *Attention Trap* 6-segment VO script (natural Bahasa Indonesia, no em/en dashes or AI clichés), and—unless the user already specified a visual style—propose **3–4 Visual Style options** (with a clear recommendation; optionally draw from `.agents/skills/lemo-opuscar/opuscar_styles_index.md`).
   - **Stop for ACC 1.** Do NOT generate TTS audio yet.
2. **ACC 2 — Audio VO + Storyboard Contact Sheet (`studio_core`):**
   - Create `projects/<id>/` with **only 3 unique files**: `project.json` (voice lines, caption rules, shots, SFX cues), `scene/world.js`, and `scene/timeline.js`.
   - Run `studio_core/generate_vo.py` → `studio_core/build_captions.py` → `studio_core/capture_keyframes.py` (`~8s`).
   - Visually inspect `02_storyboard_animatic/storyboard_3d_contact_sheet.png` with `read_file` against [`STUDIO_BRAIN.md`](./STUDIO_BRAIN.md) §3 (Pre-ACC-2 Self-Audit) and fix + re-capture (`~8s`) any violation *before* presenting to the user.
   - **Stop for ACC 2.** Do **NOT** render a draft MP4 animatic unless the user explicitly asks for one. Any visual revision only re-captures keyframes (`~8s`).
3. **Final Production — Single Master MP4 Render (`studio_core`):**
   - Run `studio_core/make_final_audio.py` (procedural SFX + `-14.0 LUFS` mastering) and `studio_core/render_final.py` (`1080x1920 @ 30fps`, `h264_nvenc` + JPEG pipe + auto `05_exports/final_contact_sheet.png` + `ffprobe`/`ebur128`).
   - Inspect `05_exports/final_contact_sheet.png` with `read_file`, verify all reported metrics directly from tool output, and deliver the final MP4.
