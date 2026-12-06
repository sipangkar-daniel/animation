# `studio_core/` — Fast Studio Pipeline

Shared 3D/Audio/Render engine for `D:\Project\animation` (2-Gate ACC workflow, zero boilerplate duplication, zero double MP4 renders).

## Shared Prefabs (`studio_core/web/`) — Always Import First
Before writing custom characters, skies, or camera helpers inside `scene/world.js` or `scene/timeline.js`, import from the shared prefabs:
- `/prefabs_human.js`: `createPerson`, `poseSeated`, `setExpression`, `solveArmIK`, `animateClapping`
- `/prefabs_env.js`: `setupStudioLighting`, `createSkyDome`, `createCloudCluster`, `createCloudShadowDisk`, `createDistantMountains`, `createTree`, `createSculptedCar`
- `/camera_rig.js`: `setCam`, `frameHeroSafe9x16`, `auditFrame` (implement optional `world.getAuditSpec(t)` so `window.__auditFrame()` checks hero area, clipping, IK hand distance, and `y=0` grounding numerically!)

## Per-Project Unique Files (Only 3 Files Needed)

```text
projects/<id>/
├── project.json          # Metadata, voice_lines, caption_rules, shots, sfx_cues
└── scene/
    ├── world.js          # buildWorld(scene, renderer, opts)
    └── timeline.js       # applyTimeline(t, world, camera, post, dom)
```

## Reusable CLI Commands (Run after `. D:\Project\animation\env.ps1`)

1. **Generate VO (`OmniVoice`, offline):**
   ```powershell
   $env:HF_HUB_OFFLINE = '1'
   & 'D:\Project\animation\tools\repos\voicestudio\.venv\Scripts\python.exe' 'D:\Project\animation\studio_core\generate_vo.py' --project 'projects\<id>'
   ```
2. **Build Word-Level Captions (`faster-whisper-small`, offline):**
   ```powershell
   $env:HF_HUB_OFFLINE = '1'
   & 'D:\Project\animation\tools\repos\voicestudio\.venv\Scripts\python.exe' 'D:\Project\animation\studio_core\build_captions.py' --project 'projects\<id>'
   ```
3. **Capture 1080x1920 WYSIWYG Style Previews (~5s, for ACC 1):**
   ```powershell
   & 'C:\Users\Daniel Sipangkar\AppData\Local\Programs\Python\Python312\python.exe' 'D:\Project\animation\studio_core\render_style_previews.py' --showcase
   ```
   *(Or `--project projects\<id> --t <sec>` when previewing an existing project across all 4 presets in `web/style_presets.js`.)*
4. **Capture 1080x1920 Storyboard & Hero Close-Up Sheets (~8s full, ~2s partial `--shots`):**
   ```powershell
   & 'C:\Users\Daniel Sipangkar\AppData\Local\Programs\Python\Python312\python.exe' 'D:\Project\animation\studio_core\capture_keyframes.py' --project 'projects\<id>'
   ```
   - Re-capture only edited shots after revisions (`--shots S01,S04`), and optionally override the 2x2 detail sheet (`--hero S01,S03,S04,S09` or `"hero_shots"` in `project.json`).
   - Prints deterministic `AUDIT WARN` lines from `window.__auditFrame()` and outputs both `02_storyboard_animatic/storyboard_3d_contact_sheet.png` and `02_storyboard_animatic/hero_closeup_sheet.png`.
4. **Synthesize SFX & Master `-14.0 LUFS` Audio:**
   ```powershell
   & 'C:\Users\Daniel Sipangkar\AppData\Local\Programs\Python\Python312\python.exe' 'D:\Project\animation\studio_core\make_final_audio.py' --project 'projects\<id>'
   ```
5. **Render Final `1080x1920 @ 30fps` MP4 (`h264_nvenc` + JPEG pipe + auto QA contact sheet):**
   ```powershell
   & 'C:\Users\Daniel Sipangkar\AppData\Local\Programs\Python\Python312\python.exe' 'D:\Project\animation\studio_core\render_final.py' --project 'projects\<id>'
   ```
