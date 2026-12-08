# Skills

Agent skills from the Tax Nuggets team. Each skill is a folder under [`skills/`](skills) that follows the open [Agent Skills](https://agentskills.io/specification) format, so it works in any agent that reads `SKILL.md`: Claude Code, Codex, OpenCode, Amp, Cursor, Gemini CLI, GitHub Copilot, Grok Build and others.

## explainer-video

Turns a major code change into a vertical explainer video of about one minute, built from the real source. Your agent reads the code, writes a cited script and a storyboard, and the skill does the rest:

- a [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) voice-over (Apache 2.0, runs locally) with a time stamp for every word;
- an animated SVG diagram whose every move lands on the word that names it, with captions and callouts;
- a music bed the skill composes itself, so there is no licence to track;
- checks that fail the render if it is over two minutes, too loud or quiet, or a caption drifts off the voice.

<img src="docs/product-launch-frame.jpg" width="360" alt="A frame from an explainer video about how we launch product changes at Tax Nuggets, in our own theme">

*A frame from a video we made with it, explaining how we launch product changes. It uses our own theme and real app screenshots.*

### Make it yours

Everything about the look and sound lives in one theme folder, and the rest of the skill never changes:

```
my-theme/
  theme.json   colours, fonts, logo and default voice
  style.md     how scenes should look, and the shape of the story
```

`theme.json` names colours by role, not by place, so every scene works in every theme:

```json
{
  "name": "Mint",
  "colors": {
    "background": "#E8F4EE", "surface": "#D3EBDF", "card": "#FFFFFF", "pale": "#F4FAF7",
    "ink": "#0F2A24", "muted": "#4D6B63", "rule": "#BCD8CB", "primary": "#0E7C66",
    "highlight": "#FF6B9A", "highlightSoft": "#FFD3E1", "success": "#3A9D23", "danger": "#D7263D"
  },
  "fonts": {
    "display": { "family": "Fraunces", "google": "Fraunces:wght@700;800" },
    "body": { "family": "DM Sans", "google": "DM+Sans:wght@400;500;600;700;800" },
    "mono": { "family": "IBM Plex Mono", "google": "IBM+Plex+Mono:wght@500;700" }
  },
  "logo": "logo.svg",
  "voice": { "name": "af_heart", "speed": 1.1 }
}
```

Copy [`themes/default/`](skills/explainer-video/themes/default), edit both files, then point a storyboard at it with `"theme": "../my-theme"` or set `EXPLAINER_THEME=/path/to/my-theme`. Fonts can also be local files, and the logo is optional. See [theming](skills/explainer-video/references/theming.md) for every field.

### Install

With the [`skills` CLI](https://github.com/vercel-labs/skills), which detects your agents and copies the skill to the right folder:

```bash
npx skills add TaxNuggetsAcademy/skills --skill explainer-video
```

Or copy `skills/explainer-video/` into your agent's skills folder yourself:

| Agent | Project folder | Personal folder |
| --- | --- | --- |
| Claude Code | `.claude/skills/` | `~/.claude/skills/` |
| Codex, OpenCode, Amp, Cursor, Gemini CLI, GitHub Copilot | `.agents/skills/` | see your agent's docs |
| Grok Build | `.grok/skills/` | `~/.grok/skills/` |

For example:

```bash
git clone https://github.com/TaxNuggetsAcademy/skills /tmp/tn-skills && cp -R /tmp/tn-skills/skills/explainer-video .agents/skills/
```

Claude Code users can also install it as a plugin:

```bash
claude plugin marketplace add TaxNuggetsAcademy/skills
```

```bash
claude plugin install explainer-video@tax-nuggets
```

### Use

Ask your agent for an explainer video of the change on your branch, or invoke the skill by name (`/explainer-video` or `$explainer-video`, depending on the agent). It only runs when asked. It shows you the script and stills before the full render.

### Requirements

- An agent that can run shell commands.
- Python 3.10-3.12 (for Kokoro), Node.js 20.11+, ffmpeg and Google Chrome.
- The first run installs pinned versions of Kokoro and `playwright-core` under `~/.cache/explainer-video/`, never in your repository.
- Tested on macOS. Captions and voices are English only.

### Example

[`examples/how-it-works`](skills/explainer-video/examples/how-it-works) is a storyboard that explains the skill itself, with a `notes.md` citing the lines behind each claim. Render it with:

```bash
skills/explainer-video/scripts/make-video.sh skills/explainer-video/examples/how-it-works/storyboard.json
```

## Layout

```
skills/<name>/          one folder per skill, in the Agent Skills format
  SKILL.md              instructions and frontmatter (name, description, license, compatibility)
  agents/openai.yaml    optional Codex display name and invocation policy
.claude-plugin/         optional Claude Code plugin and marketplace manifests
```

## Credits

Made by Tom Quirk and George Hawkins at [Tax Nuggets](https://taxnuggetsacademy.com.au).

## Licence

MIT. Kokoro and its voices are Apache 2.0. Fonts in the default theme load from Google Fonts under the SIL Open Font License; check the licence of any font or logo you add to your own theme.
