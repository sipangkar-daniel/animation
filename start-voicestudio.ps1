# Launch VoiceStudio Local Python Backend Server
. (Join-Path $PSScriptRoot 'env.ps1')

$vDir = Join-Path $PSScriptRoot 'tools\repos\voicestudio'
Push-Location $vDir
try {
    & '.\.venv\Scripts\python.exe' 'backend\main.py'
} finally {
    Pop-Location
}
