
import { IEEE_CONFERENCE_META } from './ieee-conference-content.mjs';

const IEEE_CONFERENCE_TEX = String.raw`%% Template konferensi IEEE (mengikuti IEEE-conference-template-062824.tex).
%% Kelas: IEEEtran.cls (paket TeX Live: ieeetran)
%% Sub-bab (\subsection) ada di dalam tiap bab — lihat formulir "Data Artikel".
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
