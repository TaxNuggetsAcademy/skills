#!/usr/bin/env bash
# Makes an explainer video from a storyboard folder: theme, Kokoro voice, timeline and music mix, render and checks.
# The first run installs Kokoro and playwright-core under EXPLAINER_ROOT, outside your repository.
# Usage: make-video.sh <storyboard.json> [--stills 3,20,45]
set -euo pipefail

skill_dir="$(cd "$(dirname "$0")/.." && pwd)"
repo_root="$(git rev-parse --show-toplevel 2>/dev/null || true)"
branch=default
[ -n "$repo_root" ] && branch="$(git rev-parse --abbrev-ref HEAD 2>/dev/null | tr '/' '-' || echo default)"
export EXPLAINER_ROOT="${EXPLAINER_ROOT:-/tmp/explainer-video/$branch}"
if [ -n "$repo_root" ]; then
  case "$EXPLAINER_ROOT" in "$repo_root" | "$repo_root"/*) echo "EXPLAINER_ROOT must be outside the repository." >&2; exit 1 ;; esac
fi
export HF_HOME="$EXPLAINER_ROOT/downloads/huggingface"
export VENV_PYTHON="$EXPLAINER_ROOT/venv/bin/python"

if [ ! -x "$VENV_PYTHON" ] || [ ! -d "$EXPLAINER_ROOT/node/node_modules/playwright-core" ]; then
  python_bin="$(command -v python3.12 || command -v python3.11 || command -v python3.10)" ||
    { echo "Kokoro needs Python 3.10-3.12." >&2; exit 1; }
  mkdir -p "$HF_HOME" "$EXPLAINER_ROOT/node"
  "$python_bin" -m venv "$EXPLAINER_ROOT/venv"
  # torch 2.6+ loads the downloaded weights with weights_only, so they cannot run code.
  "$VENV_PYTHON" -I -m pip install --quiet "kokoro==0.9.4" "torch>=2.6" soundfile scipy
  npm install --silent --no-save --prefix "$EXPLAINER_ROOT/node" playwright-core@1.49.1
fi

storyboard="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
story_dir="$(dirname "$storyboard")"
build="$EXPLAINER_ROOT/builds/$(basename "$story_dir")"
mkdir -p "$build/audio" "$EXPLAINER_ROOT/out"
cp "$skill_dir"/player/* "$story_dir"/*.js "$build/"

# Resolves the theme, copies its folder into the build, and writes build/storyboard.json with the theme's defaults.
node "$skill_dir/scripts/theme.mjs" "$storyboard" "$skill_dir/themes" "$build"
resolved="$build/storyboard.json"

# Speech only changes with the storyboard, and theme.mjs rewrites the resolved copy only when it changes.
if [ ! -f "$build/audio/kokoro-sentences.json" ] || [ "$resolved" -nt "$build/audio/kokoro-sentences.json" ]; then
  "$VENV_PYTHON" -I "$skill_dir/scripts/tts.py" "$resolved" "$build/audio"
fi
node "$skill_dir/scripts/build.mjs" "$resolved" "$build"

if [ "${2:-}" = "--stills" ]; then
  mkdir -p "$build/stills"
  node "$skill_dir/scripts/render.mjs" "$build" "$build/stills" --stills "$3"
  echo "Stills in $build/stills"
else
  node "$skill_dir/scripts/render.mjs" "$build" "$EXPLAINER_ROOT/out/$(basename "$story_dir").mp4"
fi
