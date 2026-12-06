# Studio Audio Assets (`assets/audio/`)

Personal voice cloning samples and rendered audio files (`*.wav`, `*.mp3`, `*.mpeg`) are excluded from git via `.gitignore` to keep the repository lightweight and protect personal voice recordings.

After cloning, you can optionally drop your own channel audio assets here:

- `voice_base_saydudu_12s.wav` + `voice_base_saydudu_transcript.txt` (or your own `voice_base_narrator_12s.wav` 10–15 second clean speech clip + matching exact transcript for zero-shot voice cloning).
- `outro_keprok_atuh.wav` (or your own `48 kHz` stereo channel signature outro normalized to `-14.0 LUFS`).

If no custom voice sample is provided, your AI agent can synthesize clean Indonesian/English narration using local TTS or any installed TTS skill/CLI.
