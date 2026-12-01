/* Selah — feelings, needs, and scripture. Fully self-contained: renders data.js and quotes
   embedded public-domain scripture (verses.js, World English Bible). Each
   passage is collapsed under its citation; click to expand. No network calls. */
(function () {
  "use strict";

  var data = window.SELAH_DATA;
  var VERSES = window.SELAH_VERSES || {};
  if (!data) return;

  var TRANSLATION = "web";
  var TRANSLATION_NAME = "World English Bible";

  var $ = function (sel) {
    return document.querySelector(sel);
  };

  function slug(str) {
    return str.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- Header text ---------- */
  function fillHeader() {
    $("#title").textContent = data.title;
    $("#subtitle").textContent = data.subtitle;
    $("#intro").textContent = data.intro;
    $("#note").textContent = data.note;
    document.title = data.title;
    $("#footer-note").textContent =
      "Passages are quoted from the " +
      TRANSLATION_NAME +
      " (public domain). Click a citation to read the passage.";
  }

  /* ---------- Feelings, sorted by name ---------- */
  function sortedEntries() {
    return data.entries.slice().sort(function (a, b) {
      return a.feeling.localeCompare(b.feeling);
    });
  }

  /* ---------- Passages (collapsible) ---------- */
  function renderPassageText(container, ref) {
    container.textContent = "";
    var entry = VERSES[ref];
    var verses = entry && entry[TRANSLATION];
    if (!verses || !verses.length) {
      container.appendChild(
        el("p", "passage-missing", ref + " — read in your own Bible.")
      );
      return;
    }
    var p = el("p", "passage-text");
    verses.forEach(function (v) {
      var num = el("sup", "vnum", String(v.v));
      num.setAttribute("aria-hidden", "true"); // keep verse text clean for screen readers
      p.appendChild(num);
      p.appendChild(document.createTextNode(v.t + " "));
    });
    container.appendChild(p);
  }

  function buildPassages(refs) {
    var box = el("div", "passages");
    refs.forEach(function (ref) {
      var det = el("details", "passage");
      det.dataset.ref = ref;

      var sum = el("summary", "passage-ref");
      sum.appendChild(el("span", "passage-ref-text", ref));
      det.appendChild(sum);

      var body = el("div", "passage-body");
      renderPassageText(body, ref);
      det.appendChild(body);

      box.appendChild(det);
    });
    return box;
  }

  /* ---------- Search index (includes the quoted verse text) ---------- */
  function searchBlob(entry) {
    var parts = [entry.feeling, entry.need, entry.restore];
    entry.scripture.forEach(function (ref) {
      parts.push(ref);
      var v = VERSES[ref];
      if (v && v[TRANSLATION]) {
        v[TRANSLATION].forEach(function (verse) {
          parts.push(verse.t);
        });
      }
    });
    return parts.join(" ").toLowerCase();
  }

  /* ---------- Cards ---------- */
  function buildCard(entry) {
    var met = !!entry.met;
    var card = el("div", "card" + (met ? " keep" : ""));
    card.id = "feeling-" + slug(entry.feeling);
    card.dataset.search = searchBlob(entry);

    card.appendChild(el("h3", "feeling", entry.feeling));

    var needRow = el("div", "row need");
    needRow.appendChild(el("span", "label", met ? "Root need (met)" : "Root need"));
    needRow.appendChild(el("p", null, entry.need));
    card.appendChild(needRow);

    var restoreRow = el("div", "row restore");
    restoreRow.appendChild(el("span", "label", met ? "Sustain" : "Balance"));
    restoreRow.appendChild(el("p", null, entry.restore));
    card.appendChild(restoreRow);

    var scriptRow = el("div", "row scripture");
    scriptRow.appendChild(el("span", "label", "Scripture"));
    scriptRow.appendChild(buildPassages(entry.scripture));
    card.appendChild(scriptRow);

    return card;
  }

  function buildContent() {
    var main = $("#content");
    var cards = el("div", "cards");
    sortedEntries().forEach(function (entry) {
      cards.appendChild(buildCard(entry));
    });
    main.appendChild(cards);
  }

  /* ---------- Jump-to list (table of contents) ---------- */
  function buildToc() {
    var toc = $("#toc");
    if (!toc) return;
    toc.textContent = "";
    toc.appendChild(el("span", "toc-label", "I’m feeling:"));
    sortedEntries().forEach(function (entry) {
      var a = el("a", "toc-link", entry.feeling);
      a.href = "#feeling-" + slug(entry.feeling);
      toc.appendChild(a);
    });
  }

  /* ---------- Search ---------- */
  function wireSearch() {
    var input = $("#search");
    var noResults = $("#no-results");
    var cards = Array.prototype.slice.call(document.querySelectorAll(".card"));

    function apply() {
      var q = input.value.trim().toLowerCase();
      var anyShown = false;
      cards.forEach(function (card) {
        var match = !q || card.dataset.search.indexOf(q) !== -1;
        card.style.display = match ? "" : "none";
        if (match) anyShown = true;

        // When a query matches inside a passage, open that passage so the
        // matching verse is visible; otherwise collapse back.
        card.querySelectorAll("details.passage").forEach(function (det) {
          if (!q) {
            det.open = false;
            return;
          }
          var body = det.querySelector(".passage-body");
          var text = body ? body.textContent.toLowerCase() : "";
          var ref = (det.dataset.ref || "").toLowerCase();
          det.open = match && (text.indexOf(q) !== -1 || ref.indexOf(q) !== -1);
        });
      });
      noResults.hidden = anyShown;
    }

    input.addEventListener("input", apply);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        input.value = "";
        apply();
      }
    });
  }

  function wireTop() {
    $("#to-top").addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---------- Printing: expand every passage, then restore ---------- */
  function wirePrint() {
    var saved = null;
    function expandAll() {
      var dets = document.querySelectorAll("details.passage");
      saved = [];
      dets.forEach(function (d) {
        saved.push(d.open);
        d.open = true;
      });
    }
    function restore() {
      if (!saved) return;
      var dets = document.querySelectorAll("details.passage");
      dets.forEach(function (d, i) {
        d.open = saved[i];
      });
      saved = null;
    }
    window.addEventListener("beforeprint", expandAll);
    window.addEventListener("afterprint", restore);
    // Safari / older engines fire matchMedia instead of before/afterprint.
    if (window.matchMedia) {
      var mql = window.matchMedia("print");
      var onChange = function (m) {
        if (m.matches) expandAll();
        else restore();
      };
      if (mql.addEventListener) mql.addEventListener("change", onChange);
      else if (mql.addListener) mql.addListener(onChange);
    }
  }

  fillHeader();
  buildContent();
  buildToc();
  wireSearch();
  wireTop();
  wirePrint();
})();
