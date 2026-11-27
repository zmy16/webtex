
import { IEEE_CONFERENCE_META } from './ieee-conference-content.mjs';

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

const mainTex = (head, body, preamble = '', packages = UNICODE_PREAMBLE) => `${head}\n${packages}\n\\input{meta}\n${preamble}\n\\begin{document}\n\n${body}\n\\input{sections}\n\n\\input{bib}\n\n\\end{document}\n`;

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
`,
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
  String.raw`\documentclass[sigconf,nonacm]{acmart}`,
  String.raw`\title{\WEBTEXtitle}
\WEBTEXauthorblockacm
\begin{abstract}
\WEBTEXabstract
\end{abstract}
\keywords{\WEBTEXkeywords}
\maketitle
`,
  '',
  '',
);

const MDPI_TEX = mainTex(
  String.raw`\documentclass[journal,article,submit,pdftex,moreauthors]{Definitions/mdpi}`,
  '',
  String.raw`\firstpage{1}
\makeatletter
\setcounter{page}{\@firstpage}
\makeatother
\pubvolume{1}
\issuenum{1}
\articlenumber{1}
\pubyear{2026}
\copyrightyear{2026}
\Title{\WEBTEXtitle}
\Author{\WEBTEXauthormdpi}
\AuthorNames{\WEBTEXfirstauthor}
\address{\WEBTEXauthoraddressmdpi}
\abstract{\WEBTEXabstract}
\keyword{\WEBTEXkeywordssemi}
`,
);

const TANDF_TEX = mainTex(
  String.raw`\documentclass{interact}
\usepackage[numbers,sort&compress]{natbib}`,
  String.raw`\articletype{ARTICLE}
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

const GENERIC_META = {
  title: 'Title of Your Paper',
  abstract:
    'Write one paragraph that stands alone. State the problem, the method, the main result with numbers, and why it matters.',
  keywords: 'keyword one, keyword two, keyword three',
  runninghead: '',
  shorttitle: 'Short Title',
  authors: [
    {
      name: 'Given Name Surname',
      dept: 'Department of Example',
      institution: 'Example University',
      city: 'City, Country',
      email: 'name@example.edu',
    },
  ],
  sections: [
    {
      title: 'Introduction',
      body: 'Explain the background and the aim of the paper. Cite earlier work like this \\cite{b1}.\n\nPut one blank line between paragraphs.',
    },
    {
      title: 'Method',
      body: 'Describe what you did. Inline math looks like $y = mx + c$, and a numbered equation looks like this:\n\n\\begin{equation}\nE = mc^2\n\\end{equation}',
    },
    {
      title: 'Results',
      body: 'Report the results and compare them with earlier work \\cite{b2}.',
    },
    {
      title: 'Conclusion',
      body: 'Summarize the main points, then state limits and future work.',
    },
  ],
};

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
      'Dua kolom, IEEEtran [conference], bab + sub-bab, thebibliography inline (template resmi IEEE).',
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
    description: 'Dua kolom, IEEEtran [journal], untuk jurnal IEEE Transactions.',
    files: { 'main.tex': IEEE_JOURNAL_TEX },
    defaultMeta: { ...GENERIC_META, runninghead: 'IEEE Transactions on Example Systems, Vol. 1, No. 1, January 2026' },
    docx: { theme: 'ieee', columns: 2, keywordsLabel: 'Index Terms' },
  },
  {
    id: 'elsevier',
    label: 'Elsevier',
    description: 'Satu kolom, elsarticle [preprint], untuk jurnal Elsevier.',
    files: { 'main.tex': ELSEVIER_TEX },
    defaultMeta: GENERIC_META,
    docx: { theme: 'elsevier', columns: 1, keywordsLabel: 'Keywords' },
  },
  {
    id: 'springer',
    label: 'Springer LNCS',
    description: 'Satu kolom, llncs, untuk prosiding Springer (Lecture Notes in Computer Science).',
    files: { 'main.tex': SPRINGER_TEX },
    defaultMeta: GENERIC_META,
    docx: { theme: 'springer', columns: 1, keywordsLabel: 'Keywords' },
  },
  {
    id: 'acm',
    label: 'ACM',
    description: 'Dua kolom, acmart [sigconf], untuk konferensi ACM.',
    files: { 'main.tex': ACM_TEX },
    defaultMeta: GENERIC_META,
    docx: { theme: 'acm', columns: 2, keywordsLabel: 'Keywords' },
  },
  {
    id: 'mdpi',
    label: 'MDPI',
    description: 'Satu kolom, kelas mdpi, untuk jurnal MDPI.',
    files: { 'main.tex': MDPI_TEX, ...MDPI_FILES },
    defaultMeta: GENERIC_META,
    docx: { theme: 'mdpi', columns: 1, keywordsLabel: 'Keywords' },
  },
  {
    id: 'taylor-francis',
    label: 'Taylor & Francis',
    description: 'Satu kolom, kelas interact, untuk jurnal Taylor & Francis.',
    files: { 'main.tex': TANDF_TEX, 'interact.cls': { asset: 'interact/interact.cls' } },
    defaultMeta: GENERIC_META,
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
