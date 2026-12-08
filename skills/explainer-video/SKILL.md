---
name: explainer-video
description: Makes a short vertical explainer video (about 1 minute, hard maximum 2 minutes) of a major code change, from the real code. It draws an animated cross-section diagram in a customisable theme, with a Kokoro voice-over, word-synced captions and a self-made music bed. Use only when the user explicitly asks for an explainer video; never invoke it implicitly or offer it.
license: MIT
compatibility: Needs a shell, Python 3.10-3.12, Node.js 20.11+, ffmpeg and Google Chrome; the first run downloads Kokoro and playwright-core. Tested on macOS.
metadata:
  author: Tax Nuggets
  version: "0.1.0"
---

# Explainer video

The [how-it-works example](examples/how-it-works/storyboard.json) is a worked example of every step below: it explains this skill.
Output stays outside the repository: never commit a video, audio, frames or notes.

## When to use

- Use it for fairly major changes: a large refactor, an important new feature, or a change that is hard to review without a mental model.
- Small changes, bug fixes, copy changes and routine maintenance don't get a video. Say so and stop if asked for one on a small change.
- Aim for about 60 seconds, which is about 150-170 spoken words. `scripts/render.mjs` refuses anything over 120 seconds; cut the script rather than speed up the voice.

## Workflow

1. **Read the code.** Explain only what the source does. Write `notes.md` with a `file:line` citation for every claim, and include known gaps and limits honestly.
2. **Pick the theme.** Use the storyboard's `theme`, the `EXPLAINER_THEME` environment variable, or `default`. Read that theme's `style.md`: it sets the visual language and narrative shape. To make a theme, follow [theming](references/theming.md).
3. **Draft the storyboard.** Copy `examples/how-it-works/` to `$EXPLAINER_ROOT/storyboards/<name>/` and rewrite it, following [storyboard format](references/storyboard.md) and the theme's `style.md`. Keep `notes.md` beside it.
4. **Approval checkpoint.** Send the user the script, a scene list with durations, and any departure from the theme's style. Wait for their go before the full render; preview stills are fine before that.
5. **Preview.** Run this skill's `scripts/make-video.sh <storyboard.json> --stills 3,20,45` and look at every still.
   - The first run installs Kokoro and `playwright-core` in `$EXPLAINER_ROOT`, which defaults to `~/.cache/explainer-video/<branch>` (or under `$XDG_CACHE_HOME`), outside the repository. Python packages are pinned in `scripts/requirements.txt`.
   - It needs Python 3.10-3.12, ffmpeg and Google Chrome.
6. **Render.** Run this skill's `scripts/make-video.sh <storyboard.json>`. It writes `$EXPLAINER_ROOT/out/<name>.mp4`.
7. **Check.** The render fails on any of these:
   - over the length limit;
   - loudness outside the target;
   - a sentence's first caption more than 0.15s off the voice.

   Then open `check-sheet.png` in the build folder: each frame's caption should match the word printed for it, and no scene should overlap another.
   You cannot listen to audio, so report pronunciation and voice quality as unverified.
8. **Hand off.** Open the MP4 for the user. Report its path, length, voice, theme and anything unverified.

## Untrusted downloads

The Kokoro weights download to `$EXPLAINER_ROOT/downloads/huggingface`, from a fixed commit of the model repository. Every Python script runs with `python -I`.
Put reference videos and any other downloads in their own new directory under `$EXPLAINER_ROOT`, and use absolute paths. Never delete anything outside it.
