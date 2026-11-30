% booklet.cls — Selah. A foldable booklet, two trim sizes.
%
%   [quarter] (default)  4.25in x 5.5in, a quarter of US Letter: four pages
%                        tile a sheet. 12pt.
%   [half]               5.5in x 8.5in, half of US Letter: two pages a sheet.
%                        14pt — the roomier, kinder read.
%
% Both are set at a large size and with the smallest safe margins, so the
% type stays readable in dim light. Each feeling is given exactly one page,
% filled with as much quoted scripture as fits (render.mjs decides how much);
% anything left over is listed as references.
%
% Imposition for printing is a separate step (impose.py -> build/impose.tex);
% this file never thinks about the paper the pages are printed on.
%
% Requires: xelatex (system/-file fonts via fontspec), needspace, xcolor,
% multicol.

\NeedsTeXFormat{LaTeX2e}
\ProvidesClass{booklet}[2026/11/30 Selah foldable booklet]
\newif\ifbk@half \bk@halffalse
\DeclareOption{half}{\bk@halftrue}
\DeclareOption{quarter}{\bk@halffalse}
\DeclareOption*{\PassOptionsToClass{\CurrentOption}{extarticle}}
\ProcessOptions\relax
\ifbk@half \LoadClass[14pt]{extarticle}\else \LoadClass[12pt]{extarticle}\fi

\RequirePackage{geometry}
\RequirePackage{fontspec}
\RequirePackage{microtype}
\RequirePackage{xcolor}
\RequirePackage{needspace}
\RequirePackage{ragged2e}
\RequirePackage{multicol}

% ----------------------------------------------------------------- colours
% Mostly black — these books are printed on laser/inkjet, often in grey.
% Every tone that carries text is kept dark (roughly 7:1 or better on white,
% and still legibly dark when a printer renders it as grey); only the
% decorative hairlines stay light.
\definecolor{ink}{HTML}{1D1C19}
\definecolor{soft}{HTML}{322F28}    % body text, the description, the note
\definecolor{label}{HTML}{463D2B}   % warm dark for the small-caps labels
\definecolor{cite}{HTML}{243E57}    % the scripture citation
\definecolor{rule}{HTML}{B9B3A6}    % decorative hairlines only (no text)
\definecolor{vnum}{HTML}{595448}    % verse numbers

% ------------------------------------------------------------------- fonts
% The static weights are instanced from the website's own variable fonts
% (print/fonts/), so the printed book and the page share a face.
% Loaded by filename from the build directory (the Makefile copies the
% TTFs there). A relative-subdir Path= is unreliable under XeTeX/kpathsea,
% so the files sit beside the .tex rather than in a fonts/ subdir.
\setmainfont{Newsreader Text}[
  Extension = .ttf ,
  UprightFont = Newsreader-Regular ,
  ItalicFont  = Newsreader-Italic ,
  BoldFont    = Newsreader-Medium ,
  BoldItalicFont = Newsreader-Italic ,
]
\newfontfamily\headfont{Fraunces Head}[
  Extension = .ttf ,
  UprightFont = Fraunces-SemiBold ,
  BoldFont    = Fraunces-SemiBold ,
  ItalicFont  = Fraunces-Medium ,
]

% ---------------------------------------------------------------- geometry
% The smallest margins that still clear the unprintable border of a typical
% laser printer. Inner carries the fold/spine; outer is the thumb edge.
\ifbk@half
  \geometry{
    paperwidth=5.5in, paperheight=8.5in,
    top=9mm, bottom=9mm, inner=12mm, outer=8mm,
    twoside, includehead=false, includefoot=false,
  }
\else
  \geometry{
    paperwidth=4.25in, paperheight=5.5in,
    top=6mm, bottom=6mm, inner=9mm, outer=6mm,
    twoside, includehead=false, includefoot=false,
  }
\fi

\pagestyle{empty}
\setlength{\parindent}{0pt}
\setlength{\parskip}{0pt}
\setlength{\emergencystretch}{2em}
\color{ink}
\RaggedRight            % a short measure justifies badly; ragged reads easier
\linespread{1.1}

% Heading sizes scale with the trim: the half-sheet gets larger display type.
\ifbk@half
  \def\sz@title{40}\def\sz@titlel{44}
  \def\sz@sub{16}\def\sz@subl{20}
  \def\sz@feeling{23}\def\sz@feelingl{26}
  \def\sz@contents{21}\def\sz@contentsl{27}
\else
  \def\sz@title{30}\def\sz@titlel{34}
  \def\sz@sub{13}\def\sz@subl{16}
  \def\sz@feeling{18}\def\sz@feelingl{21}
  \def\sz@contents{14}\def\sz@contentsl{18}
\fi

\newcommand{\softrule}{\par\noindent{\color{rule}\rule{\linewidth}{0.4pt}}\par}

% small-caps letterspaced label, like the web app's "ROOT NEED"
\newcommand{\caplabel}[1]{%
  {\headfont\footnotesize\color{label}\addfontfeature{LetterSpace=6.0}%
   \MakeUppercase{#1}}}

% ---------------------------------------------------------------- title page
% The merged first page. Top half: the name and subtitle, centred both ways.
% Bottom half: the description, with the crisis note pinned to the foot.
% \topskip is zeroed so the two halves sit flush top-to-bottom, then restored.
\newcommand{\titleleaf}[4]{%
  \thispagestyle{empty}%
  \begingroup
  \topskip=0pt\relax
  \vbox to 0.5\textheight{%
    \centering\hyphenpenalty=10000 \exhyphenpenalty=10000
    \vfill
    {\headfont\fontsize{\sz@title}{\sz@titlel}\selectfont #1\par}
    \vspace{3.5mm}%
    {\headfont\itshape\fontsize{\sz@sub}{\sz@subl}\selectfont\color{soft} #2\par}%
    \vfill
  }%
  \vskip 5mm
  {\color{soft} #3\par}%
  \vfill
  {\itshape\color{soft} #4\par}%
  \vspace{1.5mm}%
  {\footnotesize\color{soft} Scripture: World English Bible (public domain).\par}%
  \endgroup
  \clearpage}

% ---------------------------------------------------------------- contents
% A plain two-column list of the feelings, by name, set as large as the two
% columns hold without wrapping or spilling past one page. No heading or rule.
\newcommand{\contentsopen}{%
  \begingroup
  \setlength{\columnsep}{6mm}%
  \begin{multicols}{2}\raggedcolumns}
\newcommand{\cfeeling}[1]{%
  {\headfont\fontsize{\sz@contents}{\sz@contentsl}\selectfont #1\par}}
\newcommand{\contentsclose}{\end{multicols}\endgroup\clearpage}

% ---------------------------------------------------------------- a feeling
% Each feeling starts its own page. (The first \clearpage after the contents
% page is a no-op, so this adds no blank.)
\newcommand{\feeling}[1]{%
  \clearpage
  {\headfont\fontsize{\sz@feeling}{\sz@feelingl}\selectfont #1\par}
  \vspace{0.5mm}{\color{rule}\rule{\linewidth}{0.6pt}}\par
  \vspace{2.5mm}\nopagebreak}

\newcommand{\need}[2]{%
  \nopagebreak\caplabel{#1}\par\nopagebreak
  {\color{soft} #2\par}\vspace{2mm}}
\newcommand{\restore}[2]{%
  \nopagebreak\caplabel{#1}\par\nopagebreak
  #2\par\vspace{2mm}}

% ---------------------------------------------------------------- scripture
\newcommand{\scriptureopen}{\nopagebreak\caplabel{Scripture}\par\nopagebreak\vspace{0.8mm}}
\newcommand{\scriptureclose}{\vspace{1mm}}

% verse number: a raised dark marker (superscript sizes it; no extra shrink,
% so it stays legible), like the web <sup class="vnum">
\newcommand{\vnum}[1]{\textsuperscript{\color{vnum} #1}\,}

% one quoted passage: the citation, then the text, both flush to the left
% margin — the same rule as the need and balance lines above.
\newcommand{\passage}[2]{%
  \par\vspace{1mm}%
  {\headfont\small\color{cite} #1}\par\nopagebreak
  \ignorespaces #2\par}

\newcommand{\passagemissing}[1]{%
  \par\vspace{1mm}%
  {\itshape\color{soft}\small #1 — read in your own Bible.\par}}

% the longer passages, as references to open in one's own Bible — each on its
% own line (render.mjs joins them with \\), stacked rather than run inline.
\newcommand{\alsoread}[1]{%
  \par\vspace{2mm}%
  \caplabel{Read also}\par\nopagebreak\vspace{0.4mm}%
  {\headfont\small\color{cite} #1\par}}

% ---------------------------------------------------------------- blank page
% Padding so the booklet folds into full sheets (see render.mjs).
\newcommand{\blankpage}{\clearpage\thispagestyle{empty}\null}
