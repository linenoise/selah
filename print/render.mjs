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
    .replace(/'/g, "’")
    .replace(/ -- /g, " — ");
}

/* ---- passage length + fit-as-much-as-possible selection -------------- */
// Roughly how many characters of body text (the need, the balance line, and
// the quoted scripture together) a single page holds. Tuned per trim against
// the actual build so every feeling stays exactly one page: the roomier
// half-sheet fits more, the small pocket page less. The scripture budget is
// whatever is left after the need and balance prose, so a feeling with a long
// balance line simply quotes a little less — the page always fills, never
// overflows. The shortest passage is always quoted (even if it runs over);
// after that, each further passage is quoted only while the total stays in
// budget.
const PAGE_BUDGET = { half: 740, quarter: 360 };

function verseList(ref) {
  const e = VERSES[ref];
  return (e && e[TR]) || null;
}
function passageLen(ref) {
  const v = verseList(ref);
  if (!v || !v.length) return Infinity;
  return v.reduce((n, x) => n + (x.t ? x.t.length : 0), 0);
}

// Return { feat: [refs quoted in full], rest: [refs cited only] }, feat and
// rest each in the original (canonical) order so the page reads in a sensible
// sequence. `budget` is how many characters of quoted text this trim's page
// can hold; passages are chosen shortest-first to fit as many as possible.
function selectFill(refs, budget) {
  const withLen = refs.map((r, i) => ({ r, i, len: passageLen(r) }));
  const byLen = withLen.slice().sort((a, b) => a.len - b.len || a.i - b.i);
  const chosen = new Set();
  let used = 0;
  for (const p of byLen) {
    if (!isFinite(p.len)) continue; // no text on file -> list as a reference
    if (chosen.size === 0 || used + p.len <= budget) {
      chosen.add(p.i);
      used += p.len;
    }
  }
  if (chosen.size === 0 && withLen.length) chosen.add(withLen[0].i); // all missing
  const feat = withLen.filter((x) => chosen.has(x.i)).map((x) => x.r);
  const rest = withLen.filter((x) => !chosen.has(x.i)).map((x) => x.r);
  return { feat, rest };
}

/* ---- build the body -------------------------------------------------- */
const entries = DATA.entries
  .slice()
  .sort((a, b) => a.feeling.localeCompare(b.feeling));

// The two trims share the same data but have room for different amounts of
// quoted text, so each gets its own body file (filled to its own budget) and
// every feeling still lands on exactly one page.
function buildBody({ file, budget }) {
  const out = [];
  const w = (s) => out.push(s);

  // one title page: name + subtitle (top half), the description and the
  // crisis footer (bottom half).
  w(
    `\\titleleaf{${tex(DATA.title)}}{${tex(DATA.subtitle)}}` +
      `{${tex(DATA.intro)}}{${tex(DATA.note)}}`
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
    w(`\\restore{${met ? "Sustain it" : "Balance"}}{${tex(e.restore)}}`);

    const proseLen = (e.need ? e.need.length : 0) + (e.restore ? e.restore.length : 0);
    const { feat, rest } = selectFill(e.scripture, Math.max(0, budget - proseLen));
    w(`\\scriptureopen`);
    feat.forEach((ref) => {
      const v = verseList(ref);
      if (!v || !v.length) {
        w(`\\passagemissing{${tex(ref)}}`);
        return;
      }
      const body = v
        .map((x) => `\\vnum{${tex(String(x.v))}}${tex(x.t)}`)
        .join(" ");
      w(`\\passage{${tex(ref)}}{${body}}`);
    });
    if (rest.length) {
      // one reference per line, stacked (not inline)
      const joined = rest.map((r) => tex(r)).join(" \\\\ ");
      w(`\\alsoread{${joined}}`);
    }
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
      `${contentPages + pad} pages (${pad} blank pad), budget ${budget} chars`
  );
  return report;
}

const report = buildBody({ file: "body-half.tex", budget: PAGE_BUDGET.half });
buildBody({ file: "body-quarter.tex", budget: PAGE_BUDGET.quarter });
report.forEach((line) => console.log("  " + line));
