# Portable Studio Environment Activation (Windows PowerShell)
# Usage: . .\env.ps1

$StudioRoot = $PSScriptRoot
$BinDir     = Join-Path $StudioRoot '.bin'
$NpmGlobal  = Join-Path $StudioRoot '.npm-global'
$CacheRoot  = Join-Path $StudioRoot '.cache'

# Ensure temp and cache directories exist inside the studio folder
$EnsureDirs = @(
    $BinDir,
    $NpmGlobal,
    (Join-Path $CacheRoot 'tmp'),
    (Join-Path $CacheRoot 'uv'),
    (Join-Path $CacheRoot 'uv-tools'),
    (Join-Path $CacheRoot 'uv-python'),
    (Join-Path $CacheRoot 'pip'),
    (Join-Path $CacheRoot 'npm'),
    (Join-Path $CacheRoot 'pnpm-store'),
    (Join-Path $CacheRoot 'huggingface'),
    (Join-Path $CacheRoot 'torch'),
    (Join-Path $CacheRoot 'cargo-target'),
    (Join-Path $CacheRoot 'ms-playwright'),
    (Join-Path $CacheRoot 'camoufox')
)
foreach ($d in $EnsureDirs) {
    if (-not (Test-Path $d)) {
        New-Item -ItemType Directory -Force -Path $d | Out-Null
    }
}

# Prepend portable bin paths to PATH without duplicates
$PathEntries = $env:PATH -split ';' | Where-Object { $_ -ne '' }
foreach ($p in @($NpmGlobal, $BinDir)) {
    if ($PathEntries -notcontains $p) {
        $PathEntries = @($p) + $PathEntries
    }
}
$env:PATH = $PathEntries -join ';'

# Redirect TEMP/TMP and all package/model caches to the studio folder
$env:STUDIO_ROOT              = $StudioRoot
$env:TEMP                     = Join-Path $CacheRoot 'tmp'
$env:TMP                      = Join-Path $CacheRoot 'tmp'
$env:UV_CACHE_DIR             = Join-Path $CacheRoot 'uv'
$env:UV_TOOL_DIR              = Join-Path $CacheRoot 'uv-tools'
$env:UV_TOOL_BIN_DIR          = $BinDir
$env:UV_PYTHON_INSTALL_DIR    = Join-Path $CacheRoot 'uv-python'
$env:PIP_CACHE_DIR            = Join-Path $CacheRoot 'pip'
$env:NPM_CONFIG_CACHE         = Join-Path $CacheRoot 'npm'
$env:PNPM_HOME                = $NpmGlobal
$env:PNPM_STORE_PATH          = Join-Path $CacheRoot 'pnpm-store'
$env:HF_HOME                  = Join-Path $CacheRoot 'huggingface'
$env:TORCH_HOME               = Join-Path $CacheRoot 'torch'
$env:CARGO_TARGET_DIR         = Join-Path $CacheRoot 'cargo-target'
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $CacheRoot 'ms-playwright'
$env:CAMOUFOX_CACHE_DIR       = Join-Path $CacheRoot 'camoufox'
$env:FFMPEG_DIR               = Join-Path $StudioRoot 'tools\ffmpeg-shared'
$env:LIBCLANG_PATH            = Join-Path $StudioRoot 'tools\libclang-pkg\clang\native'

$FfmpegBin = Join-Path $env:FFMPEG_DIR 'bin'
if ((Test-Path $FfmpegBin) -and (($env:PATH -split ';') -notcontains $FfmpegBin)) {
    $env:PATH = "$FfmpegBin;$env:PATH"
}
