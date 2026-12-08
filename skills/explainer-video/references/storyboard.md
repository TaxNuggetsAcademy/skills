# Storyboard format

A storyboard folder holds `storyboard.json` and its scene scripts. `make-video.sh` copies them into `$EXPLAINER_ROOT/builds/<folder name>/`, together with `player/` and the theme folder.

## storyboard.json

| Field | Meaning |
| --- | --- |
| `theme` | Optional. A theme name under the skill's `themes/`, or a path to a theme folder relative to the storyboard. The default is `default`. The `EXPLAINER_THEME` environment variable overrides it. See [theming](theming.md). |
| `voice`, `speed` | Optional. Kokoro voice and speed; they override the theme's `voice`. Voices starting `a` are American English and `b` British English, such as `af_heart` (the default), `am_michael`, `bf_emma` and `bm_george`. Stay at or below 1.2. |
| `pronunciations` | Whole-word respellings the voice reads instead, such as `"PostgreSQL": "Postgres Q L"` or `"OAuth": "Oh Auth"`. Captions keep the written words. |
| `timing` | `leadIn`, `sentenceGap`, `sceneGap` and `tail`, in seconds. |
| `scenes` | Scene script file names, beside the storyboard, loaded in order. |
| `sentences` | `{ id, scene, text }`, one sentence per beat. Spell numbers and symbols out ("four thousand"), or word alignment fails. |
| `cues` | Named times: `{ sentence, word?, offset? }`, the start of that sentence or of the first matching word, plus an offset. `start` and `end` are built in. |
| `camera` | Keyframes `{ cue, offset?, x, y, s }`, in time order: the world point at the frame centre and the zoom. Two keys with the same position hold; different positions ease. |
| `callouts` | Big pop-in keywords `{ text, cue, top, alert?, hold? }`. `top` is the screen y; `alert` uses the theme's `danger` colour. |
| `captionTop` | Screen y of the caption for each scene number. Keep it clear of the diagram. |
| `endCard` | `{ cue, title, pills: [[text, tone]] }`. The tone is `""` (primary), `highlight` or `surface`. The theme's logo, if any, sits above the title. |

Tie each visual to the word that names it, so motion lands with the voice.

## Scene scripts

Each scene file calls `window.defineScene({ build(api), render(time, api) })`:

- `build` draws everything once, hidden.
- `render` sets visibility and motion for any time, with no state carried between frames, because previews render frames out of order.

`api` comes from `player/svg-kit.js` and `player/player.js`:

| Helper | Use |
| --- | --- |
| `group`, `text`, `rect`, `circle`, `stroke`, `pill`, `el` | SVG elements in world coordinates. `camera` is the root group. |
| `drawn(parent, d, options)`, `draw(path, time, start, { eraseAt })` | A path that draws itself, and erases from `eraseAt`. |
| `slab(id, x, y, width, title, headerFill, headerText, rows)` | A table or record card. It returns `rowY(index)` for links. |
| `show(node, time, start, { end, kind, duration })` | Pop, rise or fade in at `start`, and out at `end`. |
| `progress`, `clamp`, `easeInOut`, `backOut` | Easing for custom motion. |
| `cue(name, offset)` | A cue's time. An unknown name throws. |
| `overlay(html, top)`, `dim(level)` | A screen-space card (`.band` title, `.body` text), and darkening of the world behind it. |
| `COLORS` | The theme's colour roles (`background`, `surface`, `card`, `pale`, `ink`, `muted`, `rule`, `primary`, `highlight`, `highlightSoft`, `success`, `danger`) plus `white`. Use roles, never hex values, so the scene works in any theme. |

Give text the `display` or `mono` class for the theme's display or monospace font; other text uses the body font.

## Layout tips

- The frame is 1080x1920; at zoom 1 it shows 1080 world units wide. Plan the world as a main column (x 0-1080) and a right column (x 1080-2160), and pan sideways for a new topic.
- Keep text at least 26px at zoom 1.
- Captions take a strip about 100px tall at `captionTop`, and callouts are about 130px tall. Keep both clear of key labels.
- Anything that must sit behind another element has to be created first.
- The music is synthesised by `scripts/music.py`, so there is no licence to track. Use downloaded music only if the user asks, and then only a CC0-licensed track, with its source URL and licence recorded in `notes.md`.
