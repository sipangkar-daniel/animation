# Launch ComfyUI Local Server (Optimized for 6 GB VRAM)
. (Join-Path $PSScriptRoot 'env.ps1')

$cDir = Join-Path $PSScriptRoot 'tools\repos\ComfyUI'
Push-Location $cDir
try {
    & '.\.venv\Scripts\python.exe' main.py --lowvram --preview-method auto --disable-partner-nodes --listen 127.0.0.1 --port 8188
} finally {
    Pop-Location
}
