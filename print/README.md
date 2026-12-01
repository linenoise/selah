# Selah — printable booklets

Two editions of *Selah*, built from the website's own content
(`../data.js` + `../verses.js`) so the books and the page never drift apart.
Both give **each feeling its own page**, in readable type with the smallest safe
margins, and quote **as much scripture as fits** the page (shortest-first; any
left over is listed as plain references in the same Scripture section). Each
edition is **40 pages** — a multiple of four (and, for the pocket book, of
eight), so it fills whole sheets with no stray blanks.

The default imposition is **cut-and-stack**: print double-sided, cut the whole
printed stack (once for the booklet, twice for the pocket), then just **stack the
cut piles in order and staple** — no sorting of individual pages.

- **half** — 5.5 × 8.5 in (half of US Letter), two pages per landscape sheet.
  Print, cut each sheet once down the middle, stack the two piles, staple the
  spine. **10 sheets.** The roomier read.
- **quarter** — 4.25 × 5.5 in (a quarter of US Letter), four pages per sheet. A
  pocket book; cut each sheet twice, stack the four piles, staple the spine.
  **5 sheets** (40 is a multiple of 8, so every sheet is full — no blanks).

```bash
make            # build both editions (screen PDF + imposed booklet)
make half       # just the half-sheet edition
make quarter    # just the quarter-sheet (pocket) edition
make cuttest    # numbered sheets to rehearse the cut-and-stack on scrap paper
make SCHEME=fold half   # the old fold/nested imposition instead of cut-and-stack
make clean      # remove build intermediates (keeps the PDFs)
python3 impose.py --check   # verify the cut-and-stack ordering (no printing)
```

Needs **node** (to render the content) and **XeLaTeX** (TeX Live / MacTeX or
BasicTeX). The Makefile finds MacTeX/BasicTeX on its own.

```bash
brew install --cask basictex          # macOS
sudo tlmgr install extsizes pdfpages geometry microtype fontspec \
                    xcolor needspace ragged2e tex-gyre
sudo apt install texlive-xetex texlive-latex-extra fonts-texgyre   # Debian
```

## The PDFs (in `build/`)

| File | What it is |
|---|---|
| `selah-half-screen.pdf`      | 40 pages, 5.5×8.5 in, one page per page. |
| `selah-half-booklet.pdf`     | Those pages laid 2-up on landscape Letter (10 sheets), cut-and-stack. |
| `selah-quarter-screen.pdf`   | 40 pages, 4.25×5.5 in, one page per page. Read on a phone, or feed the imposition. |
| `selah-quarter-booklet.pdf`  | The same 4-up on Letter (5 sheets), cut-and-stack. |
| `selah-cuttest-booklet.pdf`  | 16 numbered pages imposed like the booklet. Print on scrap to rehearse the cut and the pile order. |
| `selah-cuttest-pocket.pdf`   | 16 numbered pages imposed like the pocket book. Same, for the 2-cut version. |

## How to print, cut, and stack

**Booklet** (half-sheet — one cut):

1. Print **`selah-half-booklet.pdf` double-sided, flipped on the SHORT edge, at
   100%** (turn off "fit to page"). Ten landscape sheets. Keep them in the order
   they come out.
2. Cut the whole stack once, down the solid centre line → a **left** pile and a
   **right** pile.
3. Put the **left pile on top of the right pile**. That's pages 1→40 in order.
4. Staple or pamphlet-stitch the **left (spine) edge**. Done.

**Pocket** (quarter-sheet — two cuts):

1. Print **`selah-quarter-booklet.pdf` double-sided, flipped on the LONG edge,
   at 100%**. Five sheets, kept in printed order.
2. Cut the whole stack twice on the two solid centre lines → four quadrant
   piles: **top-left, top-right, bottom-left, bottom-right**.
3. Stack the piles in that order — **top-left, then top-right, then bottom-left,
   then bottom-right**. That's pages 1→40 in order.
4. Staple or pamphlet-stitch the **left (spine) edge**.

Run `make cuttest` and do it once with the numbered sheets first — the big
numbers show at a glance whether the cut lands clean and the piles stack 1, 2,
3 … in order. If a pile comes out reversed, your printer stacks pages the
opposite way; flip the sheet order before cutting.

### If the pocket's front and back cut lines don't line up

The file draws both cut lines at the exact centre of every page, so any
front-to-back offset is the printer's **duplex registration drift** (the back
prints a hair off from the front, in the paper-feed direction — that's why the
horizontal line shifts but the vertical one stays put). `BACKSHIFT` (points;
1/8 inch = 9 pt) raises everything on the pocket's back side to cancel it, and
the **default is 9**, calibrated for this author's printer — so a plain `make`
already produces registered pockets, downloads included.

```bash
make cuttest                 # rehearse the default: print, hold to the light
make BACKSHIFT=0 quarter     # a printer-neutral pocket (no compensation)
make BACKSHIFT=11 quarter    # a different printer: retune and re-check
```

Changing only the `BACKSHIFT` value doesn't change an input file, so force the
rebuild with `-B` when you retune a single target (e.g. `make -B BACKSHIFT=11
quarter`). Tune the number until the lines coincide; if they get *farther*
apart, the drift runs the other way — use a negative value. The booklet
(half-sheet) has only a vertical cut, so it needs no such adjustment.

### How the ordering works (no sorting)

Cut-and-stack places the pages so that each quadrant (or half) of the sheet is a
contiguous quarter (or half) of the book, strided across the sheets, with the
duplex flip accounted for (long edge for the pocket, short edge for the
booklet). So cutting the whole pile and stacking the resulting piles yields the
book in order with no per-page collating. This is checked by simulating the cut
and stack — run `python3 impose.py --check`. `make SCHEME=fold …` is the old
alternative (a nested saddle-stitch for the booklet, a twice-folded signature
for the pocket) if you'd rather fold than cut.

## Fonts

`fonts/*.ttf` are static weights **instanced from the website's own variable
fonts** (`../fonts/*.woff2`) with fontTools, so the printed book and the page
share a face (Fraunces for the feeling titles, its Medium weight for the labels,
Newsreader for text). They are committed, so the build needs only node +
XeLaTeX. The scripture references (book chapter:verse) are set in **TeX Gyre
Heros**, a sans serif that ships with TeX Live (loaded by filename, nothing to
bundle). To regenerate the instanced faces you need `fonttools` + `brotli`.

## Files

```
Makefile            build pipeline (default scheme: cut-and-stack)
render.mjs          ../data.js + ../verses.js  ->  build/body-{quarter,half}.tex
impose.py           page imposition (quarter/half, cut/fold) + `--check`
tex/booklet.cls     trim size, type, sizes; [half] or [quarter] option
tex/screen.tex      wraps body-quarter.tex, quarter size
tex/screen-half.tex wraps body-half.tex, half size
fonts/*.ttf         static Fraunces + Newsreader, instanced from the web fonts
build/              generated .tex and the PDFs
```
