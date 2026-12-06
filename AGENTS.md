# Studio Animation AI Agent Instructions (`AGENTS.md`)

Welcome! This workspace is a portable **AI-Assisted 2D/3D Animated Video Production Studio** designed to create vertical (`9:16`, `1080x1920 @ 30fps`) or widescreen educational/explainer animations with real procedural 3D (`Three.js`), 2D vector GPU (`fframes` Rust/Skia), CAD (`forma`), custom procedural SFX, and `-14.0 LUFS` audio mastering.

## Mandatory Bootstrap & Read Order
1. **Activate local portable paths first** in every terminal command so caches stay inside this repo folder:
   - Windows PowerShell: `. .\env.ps1`
   - macOS/Linux bash/zsh: `source ./env.sh`
2. **Run `python scripts/check_studio.py`** before proposing setup or rendering work to see what tools, GPU, and tiers are already installed on this machine.
3. **If setting up on a freshly cloned machine**, follow [`AGENT_SETUP.md`](./AGENT_SETUP.md) step-by-step (starting with Tier 1 Core, then Tier 2/3 as needed).
4. **Always follow [`PIPELINE.md`](./PIPELINE.md)** and load relevant workspace skills under `.agents/skills/*/SKILL.md`:
   - Story & scripts: `storytelling-skills`, `humanizer`, `grill-me`
   - Camera & motion: `shot-director`, `motion-graphics-vocabulary`
   - 3D WebGL2 & capture: `threejs-scene`, `exploded-view`, `frame-capture`, `site-check`, `forma`
   - 2D Rust/Skia GPU: `fframes-video`
   - Optional visual style bank (use ONLY when the user hasn't picked a style yet or asks for style suggestions): `lemo-opuscar` (`.agents/skills/lemo-opuscar/opuscar_styles_index.md`)

## Core Production Rules (Do Not Skip)
- **4-Phase, 4-Approval Workflow (`PIPELINE.md` §5):**
  1. Phase 1: Research, hook-driven script (*Attention Trap*), dialogue/VO -> **Get Approval 1**.
  2. Phase 2: Propose 3–4 visual styles (if user didn't specify one), build storyboard + draft animatic -> **Get Approval 2**.
  3. Phase 3: Static character/world/prop visual QA -> **Get Approval 3** (often combined cleanly with Phase 2 in 3D procedural builds).
  4. Phase 4: Full `1080x1920 @ 30fps` render, custom SFX synthesis, `-14.0 LUFS` audio mastering, contact-sheet & `ffprobe`/`ebur128` verification -> **Final Delivery**.
- **Visual & Audio Hygiene:**
  - Never invent file paths, stats, or tool results — always run verification (`ffprobe`, `ebur128`, and inspect rendered PNG frames/contact sheets visually).
  - Keep captions box-free with word-level focus highlight in the `9:16` safe zone (`bottom ~19%–28%`, `y ≈ 1345..1540` at `1920px` height).
  - Never leave placeholder AI-slop shapes (detached arms, giant blank boxes, polka-dot textures); verify every frame visually before showing it to the user.
  - If personal audio files exist in `assets/audio/` (`voice_base_*.wav`, `outro_*.wav`), reuse them per `PIPELINE.md` §6; otherwise generate clean narration or ask the user for their voice sample/TTS preference.
