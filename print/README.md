# Selah — printable booklets

Two foldable editions of *Selah*, built from the website's own content
(`../data.js` + `../verses.js`) so the books and the page never drift apart.
Both give **each feeling its own page**, in large type with the smallest safe
margins, and quote **as much scripture as fits** the page (shortest-first; any
left over is listed as references). Each edition is **40 pages** — a multiple
of four (and, for the pocket book, of eight), so it folds into full sheets with
no stray blanks.

- **half** — 5.5 × 8.5 in (half of US Letter), two pages per landscape sheet,
  14pt. One fold, one staple, **10 sheets**. The roomier, kinder read.
- **quarter** — 4.25 × 5.5 in (a quarter of US Letter), four pages per sheet,
  12pt. A pocket book; each sheet folds twice, **5 sheets** (40 is a multiple of
  8, so the last signature is full too — no blank pages).

```bash
make            # build both editions (screen PDF + imposed booklet)
make half       # just the half-sheet edition
make quarter    # just the quarter-sheet (pocket) edition
make foldtest   # build/selah-foldtest.pdf — a numbered sheet to test the pocket fold
make SCHEME=cut quarter     # cut-and-stack imposition instead of fold
make clean      # remove build intermediates (keeps the PDFs)
```

Needs **node** (to render the content) and **XeLaTeX** (TeX Live / MacTeX or
BasicTeX). The Makefile finds MacTeX/BasicTeX on its own.

```bash
brew install --cask basictex          # macOS
sudo tlmgr install extsizes pdfpages geometry microtype fontspec \
                    xcolor needspace ragged2e
sudo apt install texlive-xetex texlive-latex-extra   # Debian
```

## The PDFs (in `build/`)

| File | What it is |
|---|---|
| `selah-half-screen.pdf`     | 40 pages, 5.5×8.5 in, one page per page. |
| `selah-half-booklet.pdf`    | Those pages laid 2-up on landscape Letter (10 sheets), to fold and staple. |
| `selah-quarter-screen.pdf`  | 40 pages, 4.25×5.5 in, one page per page. Read on a phone, or feed the imposition. |
| `selah-quarter-booklet.pdf` | The same 4-up on Letter (5 sheets), to fold and staple. |
| `selah-foldtest.pdf`        | A 2-page numbered sheet imposed like the quarter booklet. Print on scrap first to learn its fold. |

## How to print, fold, and staple

**Half-sheet** (the easy one — one fold, one staple):

1. Print **`selah-half-booklet.pdf` double-sided, flipped on the SHORT edge, at
   100%** (turn off "fit to page"). Ten landscape sheets.
2. Fold the whole stack in half down the dashed centre line.
3. Staple or pamphlet-stitch through the fold. Done.

**Quarter-sheet** (a pocket book; each sheet folds twice):

1. Print **`selah-quarter-booklet.pdf` double-sided, flipped on the LONG edge,
   at 100%**. Five sheets.
2. For each sheet: fold in half bringing the **bottom behind the top**, then in
   half bringing the **left behind the right**. The cover (page 1) ends up face
   out. The two dashed lines are the fold guides.
3. Trim the closed fold at the **bottom** so every page turns. The **left** fold
   is the spine.
4. Stack the five folded signatures in order and **staple or pamphlet-stitch the
   spine** (the left fold).

Do step 2 once with `selah-foldtest.pdf` first — the big numbers show you at a
glance whether the fold reads 1, 2, 3 … in order and which edge to trim.

### Why some cells print upside-down

A sheet folded in half *twice* only reads in order if alternate pages are set
upside-down, so the imposition rotates the bottom row 180° (`impose.py`). A
plain 4-up with everything upright folds out of order — this was checked by
simulating the fold (see the note in `impose.py`). `make SCHEME=cut quarter` is
the no-rotation alternative: print, cut the sheet into four on the centre lines,
stack the quarters in order, and bind the spine edge. (The half-sheet needs no
such rotation — its pages sit side by side and fold just once.)

## Fonts

`fonts/*.ttf` are static weights **instanced from the website's own variable
fonts** (`../fonts/*.woff2`) with fontTools, so the printed book and the page
share a face (Fraunces for headings, Newsreader for text). They are committed,
so the build needs only node + XeLaTeX. To regenerate them you need
`fonttools` + `brotli`; the instancing settings are recorded in git history.

## Files

```
Makefile            build pipeline
render.mjs          ../data.js + ../verses.js  ->  build/body-{quarter,half}.tex
impose.py           page-order + rotation (quarter/half, fold/cut)
tex/booklet.cls     trim size + fonts; [half] or [quarter] option
tex/screen.tex      wraps body-quarter.tex, quarter size
tex/screen-half.tex wraps body-half.tex, half size
fonts/*.ttf         static Fraunces + Newsreader, instanced from the web fonts
build/              generated .tex and the PDFs
```
