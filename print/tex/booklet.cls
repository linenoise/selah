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
\definecolor{label}{HTML}{272115}   % near-black warm for the small-caps labels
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
% A lighter Fraunces (the upright Medium) for the labels, so only the feeling
% heading stays at the heavier SemiBold.
\newfontfamily\headlight{Fraunces Head Medium}[
  Extension = .ttf ,
  UprightFont = Fraunces-Medium ,
  BoldFont    = Fraunces-Medium ,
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
  % top is 10mm (not 6) so the back side's top-row pages still clear the
  % printer's unprintable border after BACKSHIFT raises them ~3mm.
  \geometry{
    paperwidth=4.25in, paperheight=5.5in,
    top=10mm, bottom=6mm, inner=9mm, outer=6mm,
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
  \def\sz@title{64}\def\sz@titlel{68}
  \def\sz@sub{16}\def\sz@subl{20}
  \def\sz@feeling{23}\def\sz@feelingl{26}
  \def\sz@contents{21}\def\sz@contentsl{27}
  % body text (need / balance / quoted scripture); kept modest so each page can
  % hold more quoted scripture (render.mjs fills to the budget).
  \def\sz@body{12.5}\def\sz@bodyl{15.1}
  \def\sz@cite{11}\def\sz@citel{13.2}
  \def\sz@label{10.5}\def\sz@labell{12.6}
  \def\sz@note{11}\def\sz@notel{13.2}
\else
  \def\sz@title{48}\def\sz@titlel{52}
  \def\sz@sub{13}\def\sz@subl{16}
  \def\sz@feeling{18}\def\sz@feelingl{21}
  \def\sz@contents{13}\def\sz@contentsl{16.5}
  \def\sz@body{11}\def\sz@bodyl{13.3}
  \def\sz@cite{10}\def\sz@citel{12}
  \def\sz@label{9.5}\def\sz@labell{11.4}
  \def\sz@note{9.35}\def\sz@notel{11.2}
\fi

% The body text size is the "main content" knob. Redefine \normalsize to it so
% the need, balance, and quoted-scripture text all grow together (the feeling
% heading keeps its own explicit size). linespread still applies on top.
\renewcommand\normalsize{\fontsize{\sz@body}{\sz@bodyl}\selectfont}
\normalsize

\newcommand{\softrule}{\par\noindent{\color{rule}\rule{\linewidth}{0.4pt}}\par}

% small-caps letterspaced label, like the web app's "ROOT NEED" — lighter
% weight (Fraunces Medium), sized with the body.
\newcommand{\caplabel}[1]{%
  {\headlight\fontsize{\sz@label}{\sz@labell}\selectfont\color{label}%
   \addfontfeature{LetterSpace=6.0}\MakeUppercase{#1}}}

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
    \vspace{6mm}%
    {\headlight\fontsize{\sz@body}{\sz@bodyl}\selectfont\color{cite}%
     https://selah.stayskal.com\par}%
    \vfill
  }%
  \vskip 5mm
  {\color{soft} #3\par}%
  \vfill
  {\itshape\fontsize{\sz@note}{\sz@notel}\selectfont\color{soft} #4\par}%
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
  \vspace{0.8mm}{\color{ink}\rule{\linewidth}{1.4pt}}\par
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

% one quoted passage: the quoted text first, then its book chapter:verse
% citation on the line below it — same serif face and size as the quotation,
% both flush to the left margin.
\newcommand{\passage}[2]{% #1 = citation, #2 = quoted text
  \par\vspace{2mm}%
  \ignorespaces #2\par\nopagebreak\vspace{0.3mm}%
  {\color{cite} #1\par}}

\newcommand{\passagemissing}[1]{%
  \par\vspace{2mm}%
  {\color{cite} #1\par}}

% a remaining reference, listed within the same scripture section (no heading)
% in the same serif face and size as the quotations. One \alsoread per
% reference, with the same leading gap as \passage, so the spacing between all
% citations is uniform.
\newcommand{\alsoread}[1]{%
  \par\vspace{2mm}%
  {\color{cite} #1\par}}

% ---------------------------------------------------------------- blank page
% Padding so the booklet folds into full sheets (see render.mjs).
\newcommand{\blankpage}{\clearpage\thispagestyle{empty}\null}
