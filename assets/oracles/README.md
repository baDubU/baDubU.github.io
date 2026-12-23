# Living Oracles (Style 1): the binding's pictures

Made 2026-11-30 for Oracles Enhanced (14, `oracles2`, this folder was `tools/demo_assets/oracles2/`); on 2026-12-03 the
owner made it Living Oracles itself and 14 was removed. Living Oracles' first pictures, which these start from, are in
`tools/oracles_base/` (not served).

The build copies this folder to `/assets/oracles/`. The CSS is plain Oracles' (every `[data-theme^="oracles"]` rule,
which names its pictures by variables) plus the "Living Oracles (1), enhanced" block after it in
`tools/demo_assets/site.css`, which points the variables here. Design notes: `planning/STYLES.md` (Style 1, and the old Style 14 section); every
attempt and its scores: `planning/chatGPT_designs/Living Oracles/ENHANCED-BUILD-LOG.md`.

Made by `tools/oracles_enhanced.py` (Pillow and numpy, in the main checkout's `.venv`; Real-ESRGAN for the stamping,
see the script's docstring for where it lives):

```
.venv/bin/python tools/oracles_enhanced.py                 # all of them
.venv/bin/python tools/oracles_enhanced.py --only frame    # one (plate, frame, paper, gilt, pieces, speckle, stains)
```

The inner frame (2026-12-01, from the retired Oracles 1871 style) is pressed into that plate by a second script,
after it:

```
.venv/bin/python tools/oracles_enhanced_frame.py           # plate-framed.webp, inner-*.webp, phone-*.webp
```

Run it again whenever `oracles_enhanced.py` remakes `plate.webp`.

A picture it does not (yet) make is copied from `tools/oracles_base/` (made by
`tools/oracles_skin.py`); today that is only `leather.webp`.

| File | What it is | Made from |
|---|---|---|
| `plate-framed.webp` | the plate in use (`--lo-plate`): `plate.webp` with the inner frame (notched, curved corners) pressed in, clear inside it | `oracles_enhanced_frame.py`: the mockup's own inner fillets, deeper, worn in patches with `speckle.webp` |
| `inner-*.webp` | phones: the inner frame's four corners and four runs (a 4px strap), lossless | `oracles_enhanced_frame.py` |
| `phone-top.webp`, `phone-foot.webp` | phones: the bands across the top and foot of the frame (the crest and the closure with the vine, rope and fillets out to both sides), 690 CSS px wide, cropped by the frame (2026-12-18, B-191); the top one with the crest's tip (2026-12-21, B-199) | `oracles_enhanced_frame.py`, from `plate.webp` and `crest-top.webp` |
| `plate.webp` | the cover's frame without the inner frame (the source of `plate-framed.webp`), as Oracles' and the same size (3x mockup px) | the mockup, enlarged by `crisp` (Oracles' method) for the leather and by Real-ESRGAN for the stamping (its detail on `crisp`'s tone, where the mockup has stamping), half of `crisp`'s finest grain added back |
| `crest-top.webp`; `crest.webp`, `corner-*.webp`, `foot.webp` | the crest's finial, as Oracles'; the old phone pieces, not drawn since 2026-12-18 (`phone-*.webp` replaced them) | as the plate |
| `divider.webp` | the gilt scroll under the title | Real-ESRGAN's enlargement on the mockup's tone, lifted off the leather as Oracles' |
| `frame.webp` | new: the panels' frame, 654 x 654, slice 27 = 9 CSS px | generated: Oracles' nine bevel lines, the ridge lit from the upper left, the gilt a rounded bead of uneven leaf |
| `paper.webp` | the panels' paper, opaque, 1024px for 512 CSS px | generated: Oracles' ivory and mottle, fibres, a lit tooth |
| `gilt.webp` | new: gold leaf over the gilt lettering's gradients, mostly clear, 512px for 256 CSS px | generated |
| `speckle.webp` | the rubbed edges' mask, 512px for 256 CSS px | the flaked-leather flecks of the spine edge in the owner's photo 07 (`planning/chatGPT_designs/Living Oracles/photos-1871-third-stereotyped/07-cover-corner-upper-left-full.jpg`) |
| `stain-dark.webp`, `stain-light.webp` | the slight stains, as Oracles' | Oracles' generated stains; the light layer adds the real scuffs of the cartouche in photo 07 |
| `band-*.webp` | trials A-E (`oraclesa` to `oraclese`, 2026-12-16): the ornaments above and below the page | `tools/oracles_bands.py`, from ChatGPT's art in `planning/chatGPT_designs/Living Oracles/chatgpt-bands-2026-12-16/` |
| `b71-*.webp` | trials F and G (`oraclesf`, `oraclesg`, 2026-12-22): the binding (`top`, `side`, `foot`), the phones' bands (`phonetop`, `phonefoot`), and for G the border above and below the page (`band`, `band-foot`) and the gold scroll (`scroll`); `paper` is the theme's paper without its blotches; `crest-top-f` is F's finial | `tools/oracles_1871_cover.py`, from photographs 07, 08 and (F's curves) 14 of the 1871 cover in `planning/chatGPT_designs/Living Oracles/photos-1871-third-stereotyped/` |
| `b71-*-h.webp` | trial H, "Bindery" (`oraclesh`, 2026-12-23): the binding, the phones' bands and its own leather tile (`b71-leather-h`); `crest-top-h` is a copy of F's finial | ChatGPT's finished files, not re-encoded: `planning/chatGPT_designs/Living-Oracles-Bindery/` |
| `leather.webp` | the seamless leather tile | Oracles' own (copied) |
