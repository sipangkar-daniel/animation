# Launch Qwen3-TTS Local API Server (6 GB VRAM Tuned)
. (Join-Path $PSScriptRoot 'env.ps1')

$qDir = Join-Path $PSScriptRoot 'tools\repos\qwen3-tts-mcp'
Push-Location $qDir
try {
    & '.\.venv\Scripts\python.exe' -m uvicorn app.main:app --host 127.0.0.1 --port 8000
} finally {
    Pop-Location
}
