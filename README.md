# Selah

*Balancing feelings and needs with scripture.* A single-page, **fully
self-contained** static site: thirty-eight feelings, listed by name, each with
the need underneath the feeling, the action that brings it back into (or
sustains) balance, and the Bible passages quoted in full.

No external calls at runtime — scripture text is embedded and the fonts are
self-hosted. It works completely offline once served. The base text is set at a
generous ~16pt for comfortable reading when eyes are tired or teary.

## Deploy

Plain static files, no build step. Upload the whole folder to any web server and
point it at `index.html`:

```
index.html     markup + header controls
styles.css     styling (light + dark), @font-face
data.js        feelings content (edit here to change text)
verses.js      embedded scripture text (WEB), generated
app.js         rendering, search, collapsible passages, print
fonts/         self-hosted Fraunces + Newsreader (woff2)
```

**Cache busting:** `index.html` loads its CSS/JS with a `?v=YYYYMMDD` query
string. Bump that number whenever you change `styles.css`, `data.js`,
`verses.js`, or `app.js` so returning visitors' browsers fetch the new files
instead of a cached copy.

## Features

- **Quoted scripture** — every passage is from the **World English Bible
  (WEB)**, which is public domain and so can be bundled and redistributed
  freely.
- **Collapsible passages** — each verse is tucked under its citation; click the
  reference to expand it.
- **Search** filters by feeling, need, action, reference, *or the verse text
  itself*, and automatically opens any passage that matches.
- **Print / PDF friendly** — printing (or "Save as PDF") expands every passage
  to its full text and lays out one feeling per page, in clean black-on-white.
- Responsive and accessible: semantic landmarks and headings, a skip link,
  visible keyboard focus, labeled controls, high text/background contrast
  (WCAG AA+), reduced-motion support, and light + dark that follow the system
  setting.

> Modern copyrighted translations (ESV, NIV, NLT, CSB, NASB) are intentionally
> not included — they can't legally be bundled into a redistributable app.

## Printable booklets

The same content can be printed, folded, and stapled into a booklet, in two
sizes. Both give **each feeling its own page**, set in **large type with the
smallest safe margins** so they stay readable in dim light. Each page is filled
with **as much scripture as fits** (shortest passages first); anything left over
is listed as references to open in your own Bible. Each book is **40 pages** — a
multiple of four, so it folds into full sheets with no stray blanks. The PDFs
live in `downloads/` and are linked in the page footer:

- `selah-half-booklet.pdf` — **half-sheet** (5.5 × 8.5 in), two pages per
  landscape Letter sheet. Print double-sided (flip on the **short** edge), fold
  the whole stack down the middle, one staple through the fold. **10 sheets.**
  The roomiest, kindest read and the easiest to make.
- `selah-pocket-booklet.pdf` — **quarter-sheet** pocket book (4.25 × 5.5 in),
  four pages per Letter sheet. Print double-sided (flip on the **long** edge),
  fold each sheet twice, stack, staple the spine. **5 sheets** (40 is a multiple
  of 8, so every sheet is full — no blank pages).
- `selah-read.pdf` — one book page per page, for reading on a screen.
- `selah-fold-test.pdf` — a numbered sheet to rehearse the pocket fold on scrap.

Both are built by a small LaTeX pipeline in `print/` from this same `data.js` +
`verses.js`, so the books and the page stay in sync. See
[`print/README.md`](print/README.md) for how to rebuild them and how to fold and
staple a copy.

## Editing content

The feelings text lives in `data.js` — one flat list, sorted by name. A feeling
marked `met: true` (a need already being met) renders its labels as "Root need
(met)" and "Sustain it"; every other feeling reads "Root need" and "Balance".

The scripture text in `verses.js` is generated from public-domain sources
(bible-api.com), keyed by the reference strings in `data.js`. If you add or
change a reference, regenerate `verses.js`.

## Local preview

Scripts don't run from a `file://` URL in some browsers, so serve over HTTP:

```bash
cd selah && python3 -m http.server 8000
```

Then visit http://localhost:8000/.

## Credits

- Scripture: World English Bible (public domain).
- Fonts: [Fraunces](https://fonts.google.com/specimen/Fraunces) (headings) and
  [Newsreader](https://fonts.google.com/specimen/Newsreader) (body), SIL Open
  Font License, self-hosted in `fonts/`.
