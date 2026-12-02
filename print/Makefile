# Selah booklet — build pipeline.
#
#   make             build both editions (screen + imposed booklet)
#   make quarter     the 4.25x5.5 pocket edition (4-up, cut twice, stack)
#   make half        the 5.5x8.5 edition (2-up, cut once, stack)
#   make SCHEME=fold …   the old fold/nested imposition instead of cut-and-stack
#   make clean       remove build intermediates (keeps the PDFs)
#
# The DEFAULT imposition is cut-and-stack: print double-sided, cut the whole
# stack (once for the booklet, twice for the pocket), then just stack the cut
# piles in order and staple — no sorting of individual pages. Verify the
# ordering any time with:  python3 impose.py --check
#
# The content is the website's own data.js + verses.js — book and page are set
# from the same source. Needs node and XeLaTeX.

TEXBIN      := $(firstword $(wildcard /Library/TeX/texbin /usr/local/texlive/*/bin/*))
export PATH := $(if $(TEXBIN),$(TEXBIN):,)$(PATH)

LATEX   ?= xelatex
NODE    ?= node
BUILD   := build
SCHEME  ?= cut
# Raise the pocket's BACK side by this many points to cancel a printer's duplex
# registration drift (when the back prints low). 1/8 inch = 9 pt. The default is
# 0 — no compensation — so every build, downloads included, draws the front and
# back cut lines at the exact centre of the page, correct for a printer with no
# drift. Set BACKSHIFT to a nonzero value only to tune out a specific printer's
# drift (print one and hold it to the light to check the lines coincide).
BACKSHIFT ?= 0
LATEXOPTS := -interaction=nonstopmode -halt-on-error

BODY_H   := $(BUILD)/body-half.tex
BODY_Q   := $(BUILD)/body-quarter.tex
FONTS    := $(wildcard fonts/*.ttf)
CLS      := tex/booklet.cls

Q_SCREEN  := $(BUILD)/selah-quarter-screen.pdf
Q_BOOKLET := $(BUILD)/selah-quarter-booklet.pdf
H_SCREEN  := $(BUILD)/selah-half-screen.pdf
H_BOOKLET := $(BUILD)/selah-half-booklet.pdf

.PHONY: all quarter half clean distclean check-latex help

all: quarter half
quarter: $(Q_SCREEN) $(Q_BOOKLET)
half: $(H_SCREEN) $(H_BOOKLET)

## Regenerate the body .tex files from ../data.js and ../verses.js. One node
## run writes both; body-quarter just rides on the body-half rule.
$(BODY_H): render.mjs ../data.js ../verses.js
	@mkdir -p $(BUILD)
	@$(NODE) render.mjs
$(BODY_Q): $(BODY_H)
	@:

# Shared prep: the class and fonts beside the .tex in build/.
define prep
	@cp $(CLS) $(FONTS) $(BUILD)/
endef

## Screen PDFs — one book page per page.
$(Q_SCREEN): $(BODY_Q) $(CLS) tex/screen.tex $(FONTS) | check-latex
	$(prep)
	@cp tex/screen.tex $(BUILD)/
	@cd $(BUILD) && $(LATEX) $(LATEXOPTS) -jobname=selah-quarter-screen screen.tex >q-screen.log 2>&1 \
	  && $(LATEX) $(LATEXOPTS) -jobname=selah-quarter-screen screen.tex >q-screen.log 2>&1 \
	  || { echo "see $(BUILD)/q-screen.log"; tail -15 $(BUILD)/q-screen.log; exit 1; }
	@echo "built $(Q_SCREEN) ($$(pdfinfo $(Q_SCREEN) | awk '/Pages/{print $$2}') pages)"

$(H_SCREEN): $(BODY_H) $(CLS) tex/screen-half.tex $(FONTS) | check-latex
	$(prep)
	@cp tex/screen-half.tex $(BUILD)/
	@cd $(BUILD) && $(LATEX) $(LATEXOPTS) -jobname=selah-half-screen screen-half.tex >h-screen.log 2>&1 \
	  && $(LATEX) $(LATEXOPTS) -jobname=selah-half-screen screen-half.tex >h-screen.log 2>&1 \
	  || { echo "see $(BUILD)/h-screen.log"; tail -15 $(BUILD)/h-screen.log; exit 1; }
	@echo "built $(H_SCREEN) ($$(pdfinfo $(H_SCREEN) | awk '/Pages/{print $$2}') pages)"

## Imposed booklets.
$(Q_BOOKLET): $(Q_SCREEN) impose.py | check-latex
	@python3 impose.py --size quarter --scheme $(SCHEME) --back-dy $(BACKSHIFT) \
	  --pages $$(pdfinfo $(Q_SCREEN) | awk '/Pages/{print $$2}') \
	  --source selah-quarter-screen.pdf --out $(BUILD)/q-impose.tex
	@cd $(BUILD) && $(LATEX) $(LATEXOPTS) -jobname=selah-quarter-booklet q-impose.tex >q-book.log 2>&1 \
	  && $(LATEX) $(LATEXOPTS) -jobname=selah-quarter-booklet q-impose.tex >q-book.log 2>&1 \
	  || { echo "see $(BUILD)/q-book.log"; tail -15 $(BUILD)/q-book.log; exit 1; }
	@echo "built $(Q_BOOKLET) ($(SCHEME))"

$(H_BOOKLET): $(H_SCREEN) impose.py | check-latex
	@python3 impose.py --size half --scheme $(SCHEME) \
	  --pages $$(pdfinfo $(H_SCREEN) | awk '/Pages/{print $$2}') \
	  --source selah-half-screen.pdf --out $(BUILD)/h-impose.tex
	@cd $(BUILD) && $(LATEX) $(LATEXOPTS) -jobname=selah-half-booklet h-impose.tex >h-book.log 2>&1 \
	  && $(LATEX) $(LATEXOPTS) -jobname=selah-half-booklet h-impose.tex >h-book.log 2>&1 \
	  || { echo "see $(BUILD)/h-book.log"; tail -15 $(BUILD)/h-book.log; exit 1; }
	@echo "built $(H_BOOKLET) ($(SCHEME))"

check-latex:
	@command -v $(LATEX) >/dev/null 2>&1 || { \
	  echo "$(LATEX) not found."; \
	  echo "  macOS:  brew install --cask basictex"; \
	  echo "          sudo tlmgr install extsizes pdfpages geometry microtype \\"; \
	  echo "                              fontspec xcolor needspace ragged2e"; \
	  echo "  Debian: sudo apt install texlive-xetex texlive-latex-extra"; \
	  exit 1; }

## Remove intermediates but keep the generated PDFs.
clean:
	@find $(BUILD) -type f ! -name '*.pdf' -delete 2>/dev/null || true
	@echo "removed build intermediates; PDFs kept"

distclean:
	@rm -rf $(BUILD)

help:
	@grep -E '^(## |[a-z-]+:)' Makefile | sed -e 's/^## //' -e 's/:.*//'
