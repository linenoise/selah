# Selah booklet — build pipeline.
#
#   make             build both editions (screen + imposed booklet)
#   make quarter     the 4.25x5.5 pocket edition (4-up, cut twice, stack)
#   make half        the 5.5x8.5 edition (2-up, cut once, stack)
#   make cuttest     numbered sheets to rehearse the cut-and-stack on scrap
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
# Raise the pocket's BACK side by this many points to cancel the printer's
# duplex registration drift (the back prints low). 1/8 inch = 9 pt. The default
# is calibrated for this author's printer, so every build — including the
# downloads — comes out registered; `make BACKSHIFT=0 quarter` for a neutral
# file, or another number for a different printer (verify with `make cuttest`).
BACKSHIFT ?= 9
LATEXOPTS := -interaction=nonstopmode -halt-on-error

BODY_H   := $(BUILD)/body-half.tex
BODY_Q   := $(BUILD)/body-quarter.tex
FONTS    := $(wildcard fonts/*.ttf)
CLS      := tex/booklet.cls

Q_SCREEN  := $(BUILD)/selah-quarter-screen.pdf
Q_BOOKLET := $(BUILD)/selah-quarter-booklet.pdf
H_SCREEN  := $(BUILD)/selah-half-screen.pdf
H_BOOKLET := $(BUILD)/selah-half-booklet.pdf

.PHONY: all quarter half cuttest clean distclean check-latex help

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

## Numbered sheets imposed the cut-and-stack way, to rehearse the cut, the
## duplex flip, and the pile order on scrap paper before a real run. 16 pages
## each, so the pile stacking across several sheets is exercised.
##   pocket  -> selah-cuttest-pocket.pdf  (flip LONG edge, cut twice)
##   booklet -> selah-cuttest-booklet.pdf (flip SHORT edge, cut once)
define NUMS # $(1)=jobname $(2)=width_in $(3)=height_in
	@printf '%s\n' \
	  '\documentclass{article}' \
	  '\usepackage[paperwidth=$(2)in,paperheight=$(3)in,margin=0pt]{geometry}' \
	  '\usepackage{tikz}\pagestyle{empty}' \
	  '\begin{document}\foreach \n in {1,...,16}{%' \
	  '  \noindent\begin{tikzpicture}\useasboundingbox (0,0) rectangle ($(2)in,$(3)in);' \
	  '  \node at (0.5*$(2)in,0.5*$(3)in){\fontsize{90}{90}\selectfont\bfseries \n};' \
	  '  \node at (0.5*$(2)in,0.86*$(3)in){\Large $$\uparrow$$ top};\end{tikzpicture}\clearpage}' \
	  '\end{document}' > $(BUILD)/$(1).tex
	@cd $(BUILD) && $(LATEX) $(LATEXOPTS) $(1).tex >/dev/null 2>&1
endef

cuttest: | check-latex
	@mkdir -p $(BUILD)
	$(call NUMS,nums-q,4.25,5.5)
	@python3 impose.py --size quarter --scheme cut --back-dy $(BACKSHIFT) \
	  --pages 16 --source nums-q.pdf --out $(BUILD)/cuttest-q.tex
	@cd $(BUILD) && $(LATEX) $(LATEXOPTS) -jobname=selah-cuttest-pocket cuttest-q.tex >/dev/null 2>&1 \
	  && $(LATEX) $(LATEXOPTS) -jobname=selah-cuttest-pocket cuttest-q.tex >/dev/null 2>&1
	$(call NUMS,nums-h,5.5,8.5)
	@python3 impose.py --size half --scheme cut --pages 16 \
	  --source nums-h.pdf --out $(BUILD)/cuttest-h.tex
	@cd $(BUILD) && $(LATEX) $(LATEXOPTS) -jobname=selah-cuttest-booklet cuttest-h.tex >/dev/null 2>&1 \
	  && $(LATEX) $(LATEXOPTS) -jobname=selah-cuttest-booklet cuttest-h.tex >/dev/null 2>&1
	@rm -f $(BUILD)/nums-q.pdf $(BUILD)/nums-h.pdf
	@echo "built $(BUILD)/selah-cuttest-pocket.pdf and selah-cuttest-booklet.pdf"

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
