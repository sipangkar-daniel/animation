# `studio_core/` — Fast Studio Pipeline

Shared 3D/Audio/Render engine for `D:\Project\animation` (2-Gate ACC workflow, zero boilerplate duplication, zero double MP4 renders).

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
3. **Capture 1080x1920 Storyboard Contact Sheet (~8s, for ACC 2):**
   ```powershell
   & 'C:\Users\Daniel Sipangkar\AppData\Local\Programs\Python\Python312\python.exe' 'D:\Project\animation\studio_core\capture_keyframes.py' --project 'projects\<id>'
   ```
4. **Synthesize SFX & Master `-14.0 LUFS` Audio:**
   ```powershell
   & 'C:\Users\Daniel Sipangkar\AppData\Local\Programs\Python\Python312\python.exe' 'D:\Project\animation\studio_core\make_final_audio.py' --project 'projects\<id>'
   ```
5. **Render Final `1080x1920 @ 30fps` MP4 (`h264_nvenc` + JPEG pipe + auto QA contact sheet):**
   ```powershell
   & 'C:\Users\Daniel Sipangkar\AppData\Local\Programs\Python\Python312\python.exe' 'D:\Project\animation\studio_core\render_final.py' --project 'projects\<id>'
   ```
