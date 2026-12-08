# Style: Paper

This is the visual language for the default theme. A theme's `style.md` is where taste lives: change it, together with `theme.json`, to make the videos look like yours. Colours are named by role (`COLORS.highlight`), so this guide and the scenes work with any palette.

The player already draws the captions, callouts, fonts and end card. Scene authors choose:

- **One world.** Build a single illustrated world up piece by piece, with no hard cuts; the camera pans, tilts and zooms between areas. Use flat fills with thin `ink` outlines and layered horizontal bands.
- **Bands.** Give each layer of the system its own band, top to bottom from what the user sees to where data rests: `surface` for the interface, `primary` with lighter stripes for services and scripts, and `ink` with wavy strata for storage. Label each band with a small all-caps `pill`.
- **Cards.** Put things on `card` rectangles with rounded corners and an `ink` outline. Use `pale` for rows inside a card, `rule` for dividers and `muted` for secondary text.
- **Colour meaning.** `highlight` marks the element being talked about and anything flowing, such as arrows and data; `highlightSoft` is its quieter fill for highlighted rows. `success` means allowed, on or sent. `danger` means blocked, removed or a known gap. Keep `primary` for structure, not emphasis.
- **Pacing.** Add a new visual beat every 2-4 seconds: an arrow grows in, a label pops, an inset card slides up, or a `danger` cross marks "not this". Add one callout keyword per scene at most.
- **Type.** Titles and callouts use the display font, labels the body font, and code, file names and field names the mono font.

## Narrative shape (about 60 seconds)

1. **Hook (about 5s):** what the change does for its user.
2. **Model (about 15s):** the data or the pieces involved, and their lifecycle.
3. **Flow (about 15s):** what happens on a request, run or turn, and what reaches the user.
4. **Limits (about 15s):** guards, edge cases, and known gaps said plainly.
5. **Outro (about 5s):** a three-part summary on the end card.
