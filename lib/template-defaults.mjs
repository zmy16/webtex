const OPEN_QUOTE = '``';

export const IEEE_JOURNAL_META = {
  title: 'Bare Demo of IEEEtran.cls for IEEE Journals',
  abstract: 'The abstract goes here.',
  keywords: 'IEEE, IEEEtran, journal, LaTeX, paper, template.',
  runninghead: 'Journal of LaTeX Class Files, Vol. 14, No. 8, August 2015',
  shorttitle: 'Shell et al.: Bare Demo of IEEEtran.cls for IEEE Journals',
  authors: [
    { name: 'Michael Shell', dept: 'Department of Electrical and Computer Engineering', institution: 'Georgia Institute of Technology', city: 'Atlanta, GA 30332 USA', email: '' },
    { name: 'John Doe', dept: '', institution: 'Anonymous University', city: '', email: '' },
    { name: 'Jane Doe', dept: '', institution: 'Anonymous University', city: '', email: '' },
  ],
  sections: [
    {
      title: 'Introduction',
      body: String.raw`This demo file is intended to serve as a ${OPEN_QUOTE}starter file'' for IEEE journal papers produced under \LaTeX\ using IEEEtran.cls version 1.8b and later. I wish you the best of success.

\subsection{Subsection Heading Here}
Subsection text here.

\subsubsection{Subsubsection Heading Here}
Subsubsection text here.`,
    },
    { title: 'Conclusion', body: 'The conclusion goes here.' },
    { title: 'Acknowledgment', body: 'The authors would like to thank...', unnumbered: true },
  ],
  references: [
    { key: 'IEEEhowto:kopka', text: 'H. Kopka and P. W. Daly, A Guide to LaTeX, 3rd ed. Harlow, England: Addison-Wesley, 1999.' },
  ],
};

export const ELSEVIER_META = {
  title: 'Title',
  abstract: 'Abstract text.',
  keywords: 'keyword one, keyword two',
  runninghead: 'Journal Name',
  shorttitle: 'Title',
  authors: [{ name: 'Author Name', dept: 'Department and Organization', institution: 'Organization Name', city: 'City, Country', email: '' }],
  sections: [
    {
      title: 'Example Section',
      body: String.raw`Section text. See Subsection \ref{subsec1}.

\subsection{Example Subsection}\label{subsec1}
Subsection text.

\subsubsection{Mathematics}
This is an example for the symbol $\alpha$ tagged as inline mathematics.

\begin{equation}
f(x) = (x+a)(x+b)
\end{equation}

\begin{table}[h]
\centering
\begin{tabular}{l c r}
  1 & 2 & 3 \\
  4 & 5 & 6 \\
  7 & 8 & 9 \\
\end{tabular}
\caption{Table Caption}\label{tab1}
\end{table}

Example citation, See \cite{lamport94}.`,
    },
  ],
  references: [
    { key: 'lamport94', text: 'Leslie Lamport, LaTeX: a document preparation system, Addison Wesley, Massachusetts, 2nd edition, 1994.' },
  ],
};

export const SPRINGER_META = {
  title: 'Contribution Title',
  abstract: 'The abstract should briefly summarize the contents of the paper in 150--250 words.',
  keywords: 'First keyword, Second keyword, Another keyword',
  runninghead: '',
  shorttitle: 'Abbreviated paper title',
  authors: [
    { name: 'First Author', dept: '', institution: 'Princeton University', city: 'Princeton NJ 08544, USA', email: '' },
    { name: 'Second Author', dept: '', institution: 'Springer Heidelberg', city: 'Tiergartenstr. 17, 69121 Heidelberg, Germany', email: 'lncs@springer.com' },
    { name: 'Third Author', dept: '', institution: 'ABC Institute, Rupert-Karls-University Heidelberg', city: 'Heidelberg, Germany', email: 'abc@uni-heidelberg.de' },
  ],
  sections: [
    {
      title: 'First Section',
      body: String.raw`\subsection{A Subsection Sample}
Please note that the first paragraph of a section or subsection is not indented. The first paragraph that follows a table, figure, equation etc. does not need an indent, either.

Subsequent paragraphs, however, are indented.

\subsubsection{Sample Heading (Third Level)} Only two levels of headings should be numbered. Lower level headings remain unnumbered; they are formatted as run-in headings.

\paragraph{Sample Heading (Fourth Level)}
The contribution should contain no more than four levels of headings. Table~\ref{tab1} gives a summary of all heading levels.

\begin{table}
\caption{Table captions should be placed above the tables.}\label{tab1}
\begin{tabular}{|l|l|l|}
\hline
Heading level & Example & Font size and style\\
\hline
Title (centered) & Lecture Notes & 14 point, bold\\
1st-level heading & 1 Introduction & 12 point, bold\\
2nd-level heading & 2.1 Printing Area & 10 point, bold\\
3rd-level heading & Run-in Heading in Bold. Text follows & 10 point, bold\\
4th-level heading & Lowest Level Heading. Text follows & 10 point, italic\\
\hline
\end{tabular}
\end{table}

\noindent Displayed equations are centered and set on a separate line.
\begin{equation}
x + y = z
\end{equation}

For citations of references, we prefer the use of square brackets and consecutive numbers. Citations using labels or the author/year convention are also acceptable. The following bibliography provides a sample reference list with entries for journal articles~\cite{ref-article1}, an LNCS chapter~\cite{ref-lncs1}, a book~\cite{ref-book1}, proceedings without editors~\cite{ref-proc1}, and a homepage~\cite{ref-url1}. Multiple citations are grouped \cite{ref-article1,ref-lncs1,ref-book1}, \cite{ref-article1,ref-book1,ref-proc1,ref-url1}.`,
    },
  ],
  references: [
    { key: 'ref-article1', text: 'Author, F.: Article title. Journal 2(5), 99--110 (2016)' },
    { key: 'ref-lncs1', text: 'Author, F., Author, S.: Title of a proceedings paper. In: Editor, F., Editor, S. (eds.) CONFERENCE 2016, LNCS, vol. 9999, pp. 1--13. Springer, Heidelberg (2016). https://doi.org/10.10007/1234567890' },
    { key: 'ref-book1', text: 'Author, F., Author, S., Author, T.: Book title. 2nd edn. Publisher, Location (1999)' },
    { key: 'ref-proc1', text: 'Author, A.-B.: Contribution title. In: 9th International Proceedings on Proceedings, pp. 1--2. Publisher, Location (2010)' },
    { key: 'ref-url1', text: 'LNCS Homepage, http://www.springer.com/lncs, last accessed 2023/10/25' },
  ],
};

export const ACM_META = {
  title: 'The Name of the Title Is Hope',
  abstract:
    'A clear and well-documented LaTeX document is presented as an article formatted for publication by ACM in a conference proceedings or journal publication. Based on the acmart document class, this article presents and explains many of the common variations, as well as many of the formatting elements an author may use in the preparation of the documentation of their work.',
  keywords: 'Do, Not, Us, This, Code, Put, the, Correct, Terms, for, Your, Paper',
  runninghead: '',
  shorttitle: 'The Name of the Title Is Hope',
  authors: [
    { name: 'Ben Trovato', dept: '', institution: 'Institute for Clarity in Documentation', city: 'Dublin, Ohio, USA', email: 'trovato@corporation.com' },
    { name: 'G.K.M. Tobin', dept: '', institution: 'Institute for Clarity in Documentation', city: 'Dublin, Ohio, USA', email: 'webmaster@marysville-ohio.com' },
  ],
  sections: [
    {
      title: 'Introduction',
      body: String.raw`ACM's consolidated article template, introduced in 2017, provides a consistent \LaTeX\ style for use across ACM publications, and incorporates accessibility and metadata-extraction functionality necessary for future Digital Library endeavors. Numerous ACM and SIG-specific \LaTeX\ templates have been examined, and their unique features incorporated into this single new template.

If you are new to publishing with ACM, this document is a valuable guide to the process of preparing your work for publication. If you have published with ACM before, this document provides insight and instruction into more recent changes to the article template. The acmart document class can be used to prepare articles for any ACM publication, conference or journal, and for any stage of publication, from review to final camera-ready copy, to the author's own version, with very few changes to the source \cite{Lamport:LaTeX}.`,
    },
  ],
  references: [
    { key: 'Lamport:LaTeX', text: 'Leslie Lamport. 1994. LaTeX: A Document Preparation System (2nd ed.). Addison-Wesley, Boston, MA.' },
  ],
};

export const MDPI_META = {
  title: 'Title',
  abstract:
    "A single paragraph of about 200 words maximum. For research articles, abstracts should give a pertinent overview of the work. We strongly encourage authors to use the following style of structured abstracts, but without headings: (1) Background: Place the question addressed in a broad context and highlight the purpose of the study; (2) Methods: Describe briefly the main methods or treatments applied; (3) Results: Summarize the article's main findings; and (4) Conclusion: Indicate the main conclusions or interpretations. The abstract should be an objective representation of the article, it must not contain results which are not presented and substantiated in the main text and should not exaggerate the main conclusions.",
  keywords: 'keyword 1, keyword 2, keyword 3',
  runninghead: '',
  shorttitle: 'Title',
  authors: [
    { name: 'Firstname Lastname', dept: '', institution: 'Affiliation 1', city: '', email: 'e-mail@e-mail.com' },
    { name: 'Firstname Lastname', dept: '', institution: 'Affiliation 1', city: '', email: 'e-mail@e-mail.com' },
    { name: 'Firstname Lastname', dept: '', institution: 'Affiliation 2', city: '', email: 'e-mail@e-mail.com' },
  ],
  sections: [
    {
      title: 'Introduction',
      body: String.raw`The introduction should briefly place the study in a broad context and highlight why it is important. It should define the purpose of the work and its significance. The current state of the research field should be reviewed carefully and key publications cited. Please highlight controversial and diverging hypotheses when necessary. Finally, briefly mention the main aim of the work and highlight the principal conclusions. As far as possible, please keep the introduction comprehensible to scientists outside your particular field of research. Citing a journal paper \cite{pianini2020scr}.`,
    },
    {
      title: 'Results',
      body: String.raw`This section may be divided by subheadings. It should provide a concise and precise description of the experimental results, their interpretation as well as the experimental conclusions that can be drawn.

\subsection{Subsection}
Bulleted lists look like this:
\begin{itemize}
\item First bullet
\item Second bullet
\item Third bullet
\end{itemize}

\subsection{Figures, Tables and Schemes}
All figures and tables should be cited in the main text as Figure 1, Table 1, etc.

\begin{table}[H]
\caption{This is a table caption. Tables should be placed in the main text near to the first time they are cited.}
\centering
\begin{tabular}{ccc}
\hline
\textbf{Title 1} & \textbf{Title 2} & \textbf{Title 3}\\
\hline
entry 1 & data & data\\
entry 2 & data & data\\
\hline
\end{tabular}
\end{table}

\subsection{Formatting of Mathematical Components}
This is an example of an equation:
\begin{equation}
a + b = c
\end{equation}
Please punctuate equations as regular text.`,
    },
    {
      title: 'Discussion',
      body: 'Authors should discuss the results and how they can be interpreted in perspective of previous studies and of the working hypotheses. The findings and their implications should be discussed in the broadest context possible. Future research directions may also be highlighted.',
    },
    {
      title: 'Conclusions',
      body: 'This section is not mandatory, but can be added to the manuscript if the discussion is unusually long or complex.',
    },
  ],
  references: [
    { key: 'pianini2020scr', text: 'Author 1, A.B.; Author 2, C. Title of the article. Abbreviated Journal Name Year, Volume, page range.' },
  ],
};

export const TANDF_META = {
  title: 'Taylor & Francis LaTeX template for authors (Interact layout + NLM reference style)',
  abstract:
    "This template is for authors who are preparing a manuscript for a Taylor & Francis journal using the LaTeX document preparation system and the interact class file, which is available via selected journals' home pages on the Taylor & Francis website.",
  keywords: 'Sections; lists; figures; tables; mathematics; fonts; references; appendices',
  runninghead: '',
  shorttitle: 'Taylor & Francis LaTeX template',
  authors: [
    { name: 'A. N. Author', dept: '', institution: 'Taylor & Francis', city: '4 Park Square, Milton Park, Abingdon, UK', email: 'latex.helpdesk@tandf.co.uk' },
    { name: 'John Smith', dept: '', institution: 'Institut für Informatik, Albert-Ludwigs-Universität', city: 'Freiburg, Germany', email: '' },
  ],
  sections: [
    {
      title: 'Introduction',
      body: String.raw`In order to assist authors in the process of preparing a manuscript for a journal, the Taylor \& Francis Interact layout style has been implemented as a \LaTeXe\ class file based on the article document class. A Bib\TeX\ bibliography style file and a sample bibliography are also provided in order to assist with the formatting of your references.

Commands that differ from or are provided in addition to standard \LaTeXe\ are described in this document, which is \emph{not} a substitute for a \LaTeXe\ tutorial.

\subsection{The Interact class file}\label{class}
The interact class file preserves the standard \LaTeXe\ interface such that any document that can be produced using article.cls can also be produced with minimal alteration using the interact class file as described in this document.

If your article is accepted for publication it will be typeset as the journal requires in Minion Pro and/or Myriad Pro. Since most authors will not have these fonts installed, the page make-up is liable to alter slightly with the change of font. Also, the interact class file produces only single-column format, which is preferred for peer review and will be converted to two-column format by the typesetter if necessary during preparation of the proofs.

\subsection{Submission of manuscripts prepared using \LaTeX}
Manuscripts for possible publication should be submitted to the Editors for review as directed in the journal's Instructions for Authors, and in accordance with any technical instructions provided in the journal's ScholarOne Manuscripts or Editorial Manager site. Your \LaTeX\ source file(s), the class file and any graphics files will be required in addition to the final PDF version when final, revised versions of accepted manuscripts are submitted \cite{IEEEhowto:kopka}.`,
    },
  ],
  references: [
    { key: 'IEEEhowto:kopka', text: 'Kopka H, Daly PW. A guide to LaTeX. 3rd ed. Harlow: Addison-Wesley; 1999.' },
  ],
};
