# Notes: how the explainer-video skill works

The worked example explains this skill itself, so every claim cites a file in this skill. Paths are relative to the skill folder.

| Claim in the script | Source |
| --- | --- |
| A storyboard holds sentences, cues, camera moves and scene scripts | `references/storyboard.md` |
| Kokoro speaks each sentence (American or British by the voice's first letter) | `scripts/tts.py:30` |
| It returns a time stamp for every word | `scripts/tts.py:39-40`, `scripts/build.mjs:17` |
| Numbers must be spelled out, or alignment fails | `scripts/build.mjs:32` |
| Each animation and camera move lands on its word | `player/player.js:13` (cues), `player/player.js:28` (camera) |
| Captions follow the voice one or two words at a time | `player/player.js:39` |
| Chrome draws every frame, at 30 fps | `scripts/render.mjs:12`, `scripts/render.mjs:34` |
| ffmpeg mixes the voice and the music | `scripts/render.mjs:53`, `scripts/build.mjs:70`, `scripts/build.mjs:93` (music ducks under the voice) |
| The music is written by the skill, with no third-party licence | `scripts/music.py:3`, `scripts/build.mjs:86` |
| The render fails over two minutes | `scripts/render.mjs:11` |
| The render fails if loudness drifts from -16 LUFS | `scripts/render.mjs:77` |
| The render fails if a caption starts more than 0.15s off its word | `scripts/render.mjs:85` |
| It cannot hear itself: pronunciation is unverified | `SKILL.md` (Check step) |
| Colours, fonts, logo and voice live in one theme folder | `scripts/theme.mjs:49`, `scripts/theme.mjs:70`, `scripts/theme.mjs:80` |

## Script (about 115 words, 50 seconds)

1. Hook: This skill turns a code change into a one minute video, from the real source.
2. Model: First, your agent writes a storyboard: sentences, cues, camera moves and scene scripts.
3. Flow: Kokoro speaks each sentence… Each animation and camera move lands on the word that names it. Chrome draws every frame, and ffmpeg mixes in the voice and music it writes itself.
4. Limits: The render fails if it runs over two minutes, the loudness drifts, or a caption misses its word. It can't hear itself, so listen for pronunciation before you share it.
5. Theme: Colours, fonts, the logo and the voice live in one theme folder. Change it, and the same video looks like yours.
6. Outro: Real code. Word synced. Yours to theme.

## World

- Top band (`surface`): your repository: the code card, the storyboard, and the theme folder in the right column.
- Middle band (`primary`): the skill: voice, sync and render stations, top to bottom.
- Bottom band (`ink`): the output video, its checks and the one limit.

Every colour is a theme role, so the example renders unchanged in any theme.
