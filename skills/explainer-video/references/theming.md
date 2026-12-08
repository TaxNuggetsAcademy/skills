# Theming

Everything about how a video looks and sounds lives in a theme folder. The rest of the skill (the workflow, the player, the checks) stays the same for every theme.

```
my-theme/
  theme.json   colours, fonts, logo and default voice
  style.md     visual language: how scenes should use the colours, and the narrative shape
  fonts/       optional local font files
  logo.svg     optional end-card logo
```

## Make your own

1. Copy `themes/default/` anywhere, for example to `docs/explainer-theme/` in your repository.
2. Edit `theme.json`:
   - `colors`: all twelve roles are required. `background` is the stage behind the world. `surface`, `card` and `pale` are light fills, `ink`, `muted` and `rule` are text and lines, `primary` is your main brand colour, `highlight` and `highlightSoft` mark what is being talked about, and `success` and `danger` mean allowed and blocked.
   - `fonts`: `display`, `body` and `mono`, each with a `family` and either `google` (the Google Fonts `family=` value, such as `"Inter:wght@400;700"`) or `file` (a path inside the theme folder, such as `"fonts/Brand-Bold.woff2"`, with an optional `weight` such as `"700"`).
   - `logo`: a path inside the theme folder, or `null` for no logo on the end card.
   - `voice`: the default Kokoro `name` and `speed`. A storyboard's own `voice` and `speed` win.
3. Rewrite `style.md` in your own words: what each band means, how you use colour, the pace, and the shape of the story. Scenes are written from it, so this is the main lever on the look.
4. Point a storyboard at it with `"theme": "../explainer-theme"` (a path relative to the storyboard), or set `EXPLAINER_THEME=/absolute/path/to/my-theme` for every run. A bare name such as `"theme": "default"` looks in the skill's own `themes/`.

Only ship fonts and logos you are licensed to embed in video. A theme copied into the build is never published by the skill, but the rendered video shows them.

## Check it

Render a few stills before a full video: `scripts/make-video.sh <storyboard.json> --stills 3,20,45`. `theme.mjs` stops with a clear message if a colour role, font or logo is missing.
