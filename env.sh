#!/usr/bin/env bash
# Portable Studio Environment Activation (macOS / Linux bash & zsh)
# Usage: source ./env.sh

if [ -n "${BASH_SOURCE[0]:-}" ]; then
  STUDIO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
else
  STUDIO_ROOT="$(cd "$(dirname "$0")" && pwd)"
fi

BIN_DIR="$STUDIO_ROOT/.bin"
NPM_GLOBAL="$STUDIO_ROOT/.npm-global"
CACHE_ROOT="$STUDIO_ROOT/.cache"

mkdir -p \
  "$BIN_DIR" \
  "$NPM_GLOBAL" \
  "$CACHE_ROOT/tmp" \
  "$CACHE_ROOT/uv" \
  "$CACHE_ROOT/uv-tools" \
  "$CACHE_ROOT/uv-python" \
  "$CACHE_ROOT/pip" \
  "$CACHE_ROOT/npm" \
  "$CACHE_ROOT/pnpm-store" \
  "$CACHE_ROOT/huggingface" \
  "$CACHE_ROOT/torch" \
  "$CACHE_ROOT/cargo-target" \
  "$CACHE_ROOT/ms-playwright" \
  "$CACHE_ROOT/camoufox"

export STUDIO_ROOT
export PATH="$NPM_GLOBAL:$BIN_DIR:$PATH"
export UV_CACHE_DIR="$CACHE_ROOT/uv"
export UV_TOOL_DIR="$CACHE_ROOT/uv-tools"
export UV_TOOL_BIN_DIR="$BIN_DIR"
export UV_PYTHON_INSTALL_DIR="$CACHE_ROOT/uv-python"
export PIP_CACHE_DIR="$CACHE_ROOT/pip"
export NPM_CONFIG_CACHE="$CACHE_ROOT/npm"
export PNPM_HOME="$NPM_GLOBAL"
export PNPM_STORE_PATH="$CACHE_ROOT/pnpm-store"
export HF_HOME="$CACHE_ROOT/huggingface"
export TORCH_HOME="$CACHE_ROOT/torch"
export CARGO_TARGET_DIR="$CACHE_ROOT/cargo-target"
export PLAYWRIGHT_BROWSERS_PATH="$CACHE_ROOT/ms-playwright"
export CAMOUFOX_CACHE_DIR="$CACHE_ROOT/camoufox"
