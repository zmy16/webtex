
import { IEEE_CONFERENCE_META } from './ieee-conference-content.mjs';
import { ACM_META, ELSEVIER_META, IEEE_JOURNAL_META, MDPI_META, SPRINGER_META, TANDF_META } from './template-defaults.mjs';

const IEEE_CONFERENCE_TEX = String.raw`%% Template konferensi IEEE (mengikuti IEEE-conference-template-062824.tex).
%% Kelas: IEEEtran.cls (paket TeX Live: ieeetran)
%% Sub-bab (\subsection) ada di dalam tiap bab â€” lihat formulir "Data Artikel".
\documentclass[conference]{IEEEtran}
\IEEEoverridecommandlockouts

\usepackage{cite}
\usepackage{amsmath,amssymb,amsfonts}
\usepackage{algorithmic}
\usepackage{graphicx}
\usepackage{textcomp}
\usepackage{xcolor}
%% Dukungan Unicode: pdflatex butuh inputenc, xelatex/lualatex butuh fontspec.
%% WebTex otomatis memakai xelatex kalau dokumen memuat karakter non-Latin.
\usepackage{iftex}
\ifPDFTeX
  \usepackage[utf8]{inputenc}
  %% T1 memberi glyph untuk karakter seperti _ (underscore). Tanpa ini,
  %% IEEEtran memakai OT1 dan \_ tampil sebagai spasi.
  \usepackage[T1]{fontenc}
\else
  \usepackage{fontspec}
\fi
\def\BibTeX{{\rm B\kern-.05em{\sc i\kern-.025em b}\kern-.08em
    T\kern-.1667em\lower.7ex\hbox{E}\kern-.125emX}}

%% Judul, penulis, afiliasi, email, abstrak, kata kunci dan daftar bab
%% diisi lewat formulir "Data Artikel" di WebTex.
\input{meta}

\begin{document}

\title{\WEBTEXtitle\thanks{Identify applicable funding agency here. If none, delete this.}}

\author{\WEBTEXauthorblockconference}

\maketitle

\begin{abstract}
\WEBTEXabstract
\end{abstract}

\begin{IEEEkeywords}
\WEBTEXkeywords
\end{IEEEkeywords}

%% ===== ISI ARTIKEL =====
%% Bab dan sub-bab digenerate dari formulir (sections.tex).
\input{sections}

%% Daftar pustaka dari template resmi (thebibliography inline).
\input{bib}

\end{document}
`;

export const DEFAULT_TEMPLATE_ID = 'ieee-conference';

const UNICODE_PREAMBLE = String.raw`\usepackage{amsmath,amssymb,amsfonts}
\usepackage{graphicx}
\usepackage{xcolor}
\usepackage{iftex}
\ifPDFTeX
  \usepackage[utf8]{inputenc}
  \usepackage[T1]{fontenc}
\else
  \usepackage{fontspec}
\fi`;

const mainTex = (head, body, preamble = '', packages = UNICODE_PREAMBLE, beforeBib = '') =>
  `${head}\n${packages}\n\\input{meta}\n${preamble}\n\\begin{document}\n\n${body}\n\\input{sections}\n\n${beforeBib}\\input{bib}\n\n\\end{document}\n`;

const IEEE_JOURNAL_TEX = mainTex(
  String.raw`\documentclass[journal]{IEEEtran}`,
  String.raw`\title{\WEBTEXtitle}
\author{\WEBTEXauthorjournalnames\thanks{\WEBTEXauthorjournalthanks}}
\markboth{\WEBTEXrunninghead}{\WEBTEXshorttitle}
\maketitle
\begin{abstract}
\WEBTEXabstract
\end{abstract}
\begin{IEEEkeywords}
\WEBTEXkeywords
\end{IEEEkeywords}
\IEEEpeerreviewmaketitle
`,
  String.raw`\hyphenation{op-tical net-works semi-conduc-tor}`,
);

const ELSEVIER_TEX = mainTex(
  String.raw`\documentclass[preprint,12pt]{elsarticle}`,
  String.raw`\begin{frontmatter}
\title{\WEBTEXtitle}
\WEBTEXauthorblockelsevier
\begin{abstract}
\WEBTEXabstract
\end{abstract}
\begin{keyword}
\WEBTEXkeywordssep
\end{keyword}
\end{frontmatter}
`,
  String.raw`\journal{\WEBTEXrunninghead}`,
);

const SPRINGER_TEX = mainTex(
  String.raw`\documentclass[runningheads]{llncs}`,
  String.raw`\title{\WEBTEXtitle}
\titlerunning{\WEBTEXshorttitle}
\author{\WEBTEXauthorllncs}
\authorrunning{\WEBTEXfirstauthor\ifnum\WEBTEXauthorcount>1\ et al.\fi}
\institute{\WEBTEXauthorinstitutesllncs}
\maketitle
\begin{abstract}
\WEBTEXabstract
\keywords{\WEBTEXkeywordsand}
\end{abstract}
`,
);

const ACM_TEX = mainTex(
  String.raw`\documentclass[sigconf]{acmart}`,
  String.raw`\title{\WEBTEXtitle}
\WEBTEXauthorblockacm
\renewcommand{\shortauthors}{\WEBTEXfirstauthor\ifnum\WEBTEXauthorcount>1\ et al.\fi}
\begin{abstract}
\WEBTEXabstract
\end{abstract}
\begin{CCSXML}
<ccs2012>
 <concept>
  <concept_id>00000000.0000000.0000000</concept_id>
  <concept_desc>Do Not Use This Code, Generate the Correct Terms for Your Paper</concept_desc>
  <concept_significance>500</concept_significance>
 </concept>
</ccs2012>
\end{CCSXML}
\ccsdesc[500]{Do Not Use This Code~Generate the Correct Terms for Your Paper}
\keywords{\WEBTEXkeywords}
\maketitle
`,
  String.raw`\AtBeginDocument{\providecommand\BibTeX{{Bib\TeX}}}
\setcopyright{acmlicensed}
\copyrightyear{2018}
\acmYear{2018}
\acmDOI{XXXXXXX.XXXXXXX}
\acmConference[Conference acronym 'XX]{Make sure to enter the correct conference title from your rights confirmation email}{June 03--05, 2018}{Woodstock, NY}
\acmISBN{978-1-4503-XXXX-X/2018/06}`,
  '',
);

const MDPI_TEX = mainTex(
  String.raw`\documentclass[journal,article,submit,pdftex,moreauthors]{Definitions/mdpi}`,
  '',
  String.raw`\firstpage{1}
\makeatletter
\setcounter{page}{\@firstpage}
\makeatother
\pubvolume{xx}
\issuenum{1}
\articlenumber{5}
\pubyear{2026}
\copyrightyear{2026}
\history{Received: date; Accepted: date; Published: date}
\Title{\WEBTEXtitle}
\Author{\WEBTEXauthormdpi}
\AuthorNames{\WEBTEXfirstauthor}
\address{\WEBTEXauthoraddressmdpi}
\abstract{\WEBTEXabstract}
\keyword{\WEBTEXkeywordssemi}`,
  UNICODE_PREAMBLE,
  String.raw`\reftitle{References}
\externalbibliography{yes}
`,
);

const TANDF_TEX = mainTex(
  String.raw`\documentclass{interact}
\usepackage[numbers,sort&compress]{natbib}
\bibpunct[, ]{[}{]}{,}{n}{,}{,}
\renewcommand\bibfont{\fontsize{10}{12}\selectfont}`,
  String.raw`\articletype{ARTICLE TEMPLATE}
\title{\WEBTEXtitle}
\author{\WEBTEXauthorblocktandf}
\maketitle
\begin{abstract}
\WEBTEXabstract
\end{abstract}
\begin{keywords}
\WEBTEXkeywordssemi
\end{keywords}
`,
);

const vendored = (...entries) => Object.fromEntries(entries.map(([target, asset]) => [target, { asset }]));

const MDPI_FILES = vendored(
  ...['mdpi.cls', 'journalnames.tex', 'logo-mdpi.eps', 'logo-mdpi-eps-converted-to.pdf', 'logo-orcid.eps', 'logo-orcid-eps-converted-to.pdf'].map(
    (name) => [`Definitions/${name}`, `mdpi/Definitions/${name}`],
  ),
);

export const TEMPLATES = [
  {
    id: 'ieee-conference',
    label: 'IEEE Conference',
    description:
      'Dua kolom, IEEEtran [conference], isi dan susunan sama dengan template resmi IEEE (IEEE-conference-template).',
    files: {
      'main.tex': IEEE_CONFERENCE_TEX,
      'fig1.png': { asset: 'fig1.png' },
    },
    defaultMeta: IEEE_CONFERENCE_META,
    docx: { theme: 'ieee', columns: 2, keywordsLabel: 'Index Terms' },
  },
  {
    id: 'ieee-journal',
    label: 'IEEE Journal',
    description: 'Dua kolom, IEEEtran [journal], isi dan susunan sama dengan contoh resmi bare_jrnl.tex.',
    files: { 'main.tex': IEEE_JOURNAL_TEX },
    defaultMeta: IEEE_JOURNAL_META,
    docx: { theme: 'ieee', columns: 2, keywordsLabel: 'Index Terms' },
  },
  {
    id: 'elsevier',
    label: 'Elsevier',
    description: 'Satu kolom, elsarticle [preprint], isi dan susunan sama dengan elsarticle-template-num.tex.',
    files: { 'main.tex': ELSEVIER_TEX },
    defaultMeta: ELSEVIER_META,
    docx: { theme: 'elsevier', columns: 1, keywordsLabel: 'Keywords' },
  },
  {
    id: 'springer',
    label: 'Springer LNCS',
    description: 'Satu kolom, llncs, isi dan susunan sama dengan samplepaper.tex dari Springer.',
    files: { 'main.tex': SPRINGER_TEX },
    defaultMeta: SPRINGER_META,
    docx: { theme: 'springer', columns: 1, keywordsLabel: 'Keywords' },
  },
  {
    id: 'acm',
    label: 'ACM',
    description: 'Dua kolom, acmart [sigconf], isi dan susunan sama dengan sample-sigconf.tex dari ACM.',
    files: { 'main.tex': ACM_TEX },
    defaultMeta: ACM_META,
    docx: { theme: 'acm', columns: 2, keywordsLabel: 'Keywords' },
  },
  {
    id: 'mdpi',
    label: 'MDPI',
    description: 'Satu kolom, kelas mdpi, isi dan susunan sama dengan template.tex dari MDPI.',
    files: { 'main.tex': MDPI_TEX, ...MDPI_FILES },
    defaultMeta: MDPI_META,
    docx: { theme: 'mdpi', columns: 1, keywordsLabel: 'Keywords' },
  },
  {
    id: 'taylor-francis',
    label: 'Taylor & Francis',
    description: 'Satu kolom, kelas interact, isi dan susunan sama dengan interactnlmsample.tex dari Taylor & Francis.',
    files: { 'main.tex': TANDF_TEX, 'interact.cls': { asset: 'interact/interact.cls' } },
    defaultMeta: TANDF_META,
    docx: { theme: 'tandf', columns: 1, keywordsLabel: 'Keywords' },
  },
];

export function listTemplates() {
  return TEMPLATES.map(({ id, label, description }) => ({ id, label, description }));
}

export function getTemplate(id) {
  const fallback = TEMPLATES[0];
  if (id === undefined || id === null || id === '') return fallback;
  const template = TEMPLATES.find((candidate) => candidate.id === id);
  if (!template) {
    throw new Error(
      `template tidak dikenal: ${JSON.stringify(id)}. Pilihan: ${TEMPLATES.map((t) => t.id).join(', ')}`,
    );
  }
  return template;
}
