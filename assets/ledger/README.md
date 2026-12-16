# Church Ledger (style 5): the cover's pictures

The build copies this folder to `/assets/ledger/`. The CSS is the "Style 6 · Church Ledger" block at the end of
`tools/demo_assets/site.css`; the design notes are in `planning/STYLES.md`.

Every file except `frame.js` is made by `tools/ledger_skin.py` (Pillow and numpy, in the main checkout's `.venv`) from
the owner's three photographs of his 1930s ledger, `planning/bonusContent/ChurchLedger/`:

```
.venv/bin/python tools/ledger_skin.py                 # writes this folder (about a minute)
.venv/bin/python tools/ledger_skin.py --only cover    # just cover.svg, crest.svg, foot.svg
.venv/bin/python tools/ledger_skin.py --fit-key       # also re-fit the Greek key (key.json)
```

"Cover px" below are pixels of the straightened covers (the heavy rule's outer edge is 615 x 1064 of them; about one
photo pixel each, and about life size on a screen).

| File | What it is | Used for |
|---|---|---|
| `cover.svg` | the medallion (oval ring, its scalloped band, the scrolled finials) traced in vector from the average of eight registered copies (the back cover and the front with its banner and lettering masked, each also mirrored left to right, turned a half turn, and both), and the slanting banner redrawn to its measured lines (angle -17.8°, two strips of hollow dots every 25.2 cover px, upright ends with notches) with its four end curls traced from the back | the homepage title plate; the title is real text laid in the banner by CSS |
| `cover.json` | where the banner's centre and band are in `cover.svg` (fractions of its width), and its angle | the numbers in the CSS for the title |
| `crest.svg`, `foot.svg` | the medallion's top and bottom finials on their own (`foot.svg` cuts through its scrolls: spare) | `crest.svg` turned over is the tailpiece above the footer |
| `key.json` | the Greek key: one closed 12-point hook outline per period (42.6 cover px), its line width and the heavy rule, fitted to the border averaged along the covers' bottom edges | copied into `frame.js` |
| `frame.js` | hand-written: draws the border round the whole page (an SVG) from the key, with mirror joins at every corner and at the middle of each upright side, as the printer's border has; the red leather tips at the right-hand corners; and makes reading text sit on the paper's rules | loaded by `site.js` while the style is on |
| `cloth.webp` | 1x: a flattened, seamless patch of the back cover's book cloth (no ink) | the cover everywhere |
| `leather.webp` | generated: crimson pebble grain (periodic noise), the colour as the front's tips read | the leather tips |
| `paper.webp` | 1x: the ledger page's faint mottle, as darkening only (the rules are drawn in CSS) | the manila paper |
