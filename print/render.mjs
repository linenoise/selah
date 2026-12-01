/* render.mjs — turn the web app's own data.js + verses.js into LaTeX.
 *
 * The booklet is set from exactly the same content as the website, so a
 * change to ../data.js or ../verses.js changes both or neither. Output is
 * build/body.tex, which tex/screen.tex wraps into the small-page PDF.
 *
 * Each feeling gets exactly one page. As much scripture as FITS that page is
 * quoted in full (shortest-first, up to a per-trim character budget); anything
 * left over is listed as book-chapter-verse for the reader to open in their
 * own Bible. The page count is padded to a multiple of four so the booklet
 * folds into full sheets with no stray blanks inside.
 *
 *   node render.mjs            # writes build/body.tex
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

// data.js / verses.js assign to window.* — run them with a stub window.
const sandbox = { window: {} };
function load(file) {
  const code = readFileSync(join(root, file), "utf8");
  new Function("window", code)(sandbox.window);
}
load("data.js");
load("verses.js");
const DATA = sandbox.window.SELAH_DATA;
const VERSES = sandbox.window.SELAH_VERSES || {};
const TR = "web"; // World English Bible

/* ---- LaTeX escaping -------------------------------------------------- */
function tex(s) {
  if (s == null) return "";
  return String(s)
    .replace(/\\/g, "\\textbackslash{}")
    .replace(/([&%$#_{}])/g, "\\$1")
    .replace(/~/g, "\\textasciitilde{}")
    .replace(/\^/g, "\\textasciicircum{}")
    // straight quotes -> typographic, so the book reads like a book
    .replace(/(^|[\s([])"/g, "$1“")
    .replace(/"/g, "”")
    .replace(/(\w)'(\w)/g, "$1’$2") // contractions
    .replace(/(^|[\s([])'/g, "$1‘")
    .replace(/'/g, "’");
}

/* ---- passage length + fill-the-page selection ------------------------ */
// Fit each feeling's page by estimating how many LINES it will take, so every
// page fills to near its own capacity: every reference appears (a full
// quotation when there is room, otherwise just the citation), and quotations
// are added shortest-first until the page is as full as it goes without
// spilling to a second page. Tuned per trim against the actual build.
//   cpl : characters per line (kept low = a safe over-estimate of wrapping)
//   cap : total body lines a page holds
//   oh  : fixed overhead lines (feeling heading + rule + the three labels + gaps)
const TRIM = {
  half: { cpl: 50, cap: 39.0, oh: 8.0 },
  quarter: { cpl: 44, cap: 25.0, oh: 7.5 },
};
const ITEM_GAP = 0.4; // the blank gap above each scripture item, in lines

function verseList(ref) {
  const e = VERSES[ref];
  return (e && e[TR]) || null;
}
function passageLen(ref) {
  const v = verseList(ref);
  if (!v || !v.length) return Infinity;
  return v.reduce((n, x) => n + (x.t ? x.t.length : 0), 0);
}

// Return { feat: [refs quoted in full], rest: [refs cited only] }, each in the
// original (canonical) order. Starts with every reference cited (one line
// each), then promotes passages to full quotations shortest-first while the
// estimated line count still fits the page.
function selectFill(refs, trim, needLen, balanceLen) {
  const m = TRIM[trim];
  const lf = (L) => Math.max(1, Math.ceil(L / m.cpl)); // lines for a text block
  const items = refs.map((r, i) => ({ r, i, len: passageLen(r) }));
  let lines =
    m.oh + lf(needLen) + lf(balanceLen) + items.length * (1 + ITEM_GAP);
  const quoted = new Set();
  const byLen = items.slice().sort((a, b) => a.len - b.len || a.i - b.i);
  for (const p of byLen) {
    if (!isFinite(p.len)) continue; // no text on file -> stays a citation
    const add = lf(p.len); // quoting adds its text lines (citation line stays)
    if (quoted.size === 0 || lines + add <= m.cap) {
      quoted.add(p.i);
      lines += add;
    }
  }
  if (quoted.size === 0 && items.length) quoted.add(items[0].i);
  const feat = items.filter((x) => quoted.has(x.i)).map((x) => x.r);
  const rest = items.filter((x) => !quoted.has(x.i)).map((x) => x.r);
  return { feat, rest };
}

/* ---- build the body -------------------------------------------------- */
const entries = DATA.entries
  .slice()
  .sort((a, b) => a.feeling.localeCompare(b.feeling));

// The two trims share the same data but have room for different amounts of
// quoted text, so each gets its own body file (filled to its own budget) and
// every feeling still lands on exactly one page.
function buildBody({ file, trim }) {
  const out = [];
  const w = (s) => out.push(s);

  // one title page: name + subtitle (top half), the description and the
  // crisis footer (bottom half). The note flows as one paragraph.
  // On the title page the crisis note breaks to a new line before the
  // "In a mental-health crisis…" sentence (a forced break, booklet only —
  // the website keeps the note as one flowing paragraph).
  const note = tex(DATA.note).replace(/(doctor\.)\s+(In\b)/, "$1\\\\$2");
  w(
    `\\titleleaf{${tex(DATA.title)}}{${tex(DATA.subtitle)}}` +
      `{${tex(DATA.intro)}}{${note}}`
  );

  // contents — the feelings at a glance
  w(`\\contentsopen`);
  entries.forEach((e) => w(`\\cfeeling{${tex(e.feeling)}}`));
  w(`\\contentsclose`);

  // one page per feeling
  const report = [];
  entries.forEach((e) => {
    const met = !!e.met;
    w(`\\feeling{${tex(e.feeling)}}`);
    w(`\\need{${met ? "Root need (met)" : "Root need"}}{${tex(e.need)}}`);
    w(`\\restore{${met ? "Sustain" : "Balance"}}{${tex(e.restore)}}`);

    const needLen = e.need ? e.need.length : 0;
    const balanceLen = e.restore ? e.restore.length : 0;
    const { feat, rest } = selectFill(e.scripture, trim, needLen, balanceLen);
    w(`\\scriptureopen`);
    feat.forEach((ref) => {
      const v = verseList(ref);
      if (!v || !v.length) {
        w(`\\passagemissing{${tex(ref)}}`);
        return;
      }
      // quoted text only — no inline verse numbers
      const body = v.map((x) => tex(x.t)).join(" ");
      w(`\\passage{${tex(ref)}}{${body}}`);
    });
    // the remaining references, each its own line with the same leading gap as
    // a quoted passage, so the spacing between citations is uniform
    rest.forEach((ref) => w(`\\alsoread{${tex(ref)}}`));
    w(`\\scriptureclose`);

    report.push(
      `${e.feeling}: quote [${feat.join(", ")}]` +
        (rest.length ? ` | cite [${rest.join(", ")}]` : "")
    );
  });

  // No back page: the last feeling alphabetically (Tempted) is the back cover.
  // Pages = title + contents + one per feeling; pad to a multiple of four so
  // the booklet fills whole sheets. With the current count this pad is zero,
  // which keeps the last feeling on the back page.
  const contentPages = 2 + entries.length;
  const pad = (4 - (contentPages % 4)) % 4;
  for (let i = 0; i < pad; i++) w(`\\blankpage`);

  writeFileSync(join(here, "build", file), out.join("\n") + "\n");
  console.log(
    `wrote build/${file} — ${entries.length} feelings, ` +
      `${contentPages + pad} pages (${pad} blank pad), trim ${trim}`
  );
  return report;
}

const report = buildBody({ file: "body-half.tex", trim: "half" });
buildBody({ file: "body-quarter.tex", trim: "quarter" });
report.forEach((line) => console.log("  " + line));
