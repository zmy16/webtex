
import { sanitizeSectionBody } from './sanitize.mjs';

export const DEFAULT_AUTHORS = [
  {
    name: 'Ada Lovelace',
    dept: 'Department of Computing',
    institution: 'Example University',
    city: 'London, United Kingdom',
    email: 'ada@example.edu',
  },
];

export const AUTHOR_FIELDS = [
  { key: 'name', label: 'Nama penulis', hint: 'Contoh: Ada Lovelace' },
  { key: 'dept', label: 'Departemen', hint: 'Baris 1 afiliasi. Contoh: Department of Computing' },
  { key: 'institution', label: 'Institusi', hint: 'Baris 2 afiliasi. Contoh: Example University' },
  { key: 'city', label: 'Kota, negara', hint: 'Baris 3 afiliasi. Contoh: London, United Kingdom' },
  { key: 'email', label: 'Email', hint: 'Contoh: ada@example.edu' },
];

export const DEFAULT_SECTIONS = [
  {
    title: 'Pendahuluan',
    body: 'Tulis latar belakang, masalah yang diangkat, dan tujuan tulisanmu di sini.\n\nPisahkan paragraf dengan satu baris kosong.',
  },
  {
    title: 'Pembahasan',
    body: 'Tulis isi utama di sini. Rumus boleh ditulis langsung, misalnya $y = mx + c$, atau rumus bernomor dengan \\begin{equation}...\\end{equation}.',
  },
  {
    title: 'Kesimpulan',
    body: 'Ringkas poin utama, lalu sebutkan saran atau arah lanjutan.',
  },
];

export const DEFAULT_META = {
  title: 'Judul Artikel Anda: Subjudul yang Ringkas dan Informatif',
  abstract:
    'Abstrak harus berdiri sendiri, padat, dan biasanya 150--250 kata: masalah yang diteliti, metode yang diusulkan, hasil utama beserta angka, dan implikasinya. Hindari sitasi dan singkatan yang tidak didefinisikan di sini.',
  keywords: 'kata kunci, dipisah koma, urut abjad, tiga sampai lima kata',
  runninghead: 'IEEE Transactions on Example Systems, Vol.~1, No.~1, January~2026',
  shorttitle: 'Judul Pendek Artikel',
  authors: DEFAULT_AUTHORS,
  sections: DEFAULT_SECTIONS,
};

export const META_FIELDS = [
  { key: 'title', label: 'Judul artikel', type: 'text', hint: 'Boleh pakai titik dua untuk subjudul.' },
  { key: 'abstract', label: 'Abstrak', type: 'textarea', hint: 'Pisahkan paragraf dengan satu baris kosong.' },
  { key: 'keywords', label: 'Kata kunci', type: 'text', hint: 'Pisahkan dengan koma.' },
  { key: 'runninghead', label: 'Running head (kiri)', type: 'text', hint: 'Header halaman gaya IEEE. Hanya untuk template IEEE.' },
  { key: 'shorttitle', label: 'Judul pendek', type: 'text', hint: 'Dipakai di running head kanan.' },
];

const ESCAPES = {
  '\\': '\\textbackslash{}',
  '{': '\\{',
  '}': '\\}',
  $: '\\$',
  '&': '\\&',
  '#': '\\#',
  _: '\\_',
  '%': '\\%',
  '^': '\\textasciicircum{}',
};

export function latexEscape(value) {
  return String(value ?? '').replace(/[\\{}$&#_%^]/g, (char) => ESCAPES[char]);
}

export function latexParagraphs(value) {
  const paragraphs = String(value ?? '')
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\n/g, ' ').trim())
    .filter(Boolean);
  return paragraphs.map(latexEscape).join('\\par\n');
}

function inline(value) {
  return latexEscape(String(value ?? '').replace(/\s*\n\s*/g, ' ').trim());
}

export function normaliseAuthors(input) {
  const list = Array.isArray(input) && input.length > 0 ? input : DEFAULT_AUTHORS;
  return list.map((author) => {
    const normalised = {};
    for (const { key } of AUTHOR_FIELDS) {
      normalised[key] = typeof author?.[key] === 'string' ? author[key] : '';
    }
    return normalised;
  });
}

export function normaliseSections(input) {
  const list = Array.isArray(input) ? input : [];
  return list
    .map((section) => ({
      title: typeof section?.title === 'string' ? section.title : '',
      body: typeof section?.body === 'string' ? section.body : '',
      unnumbered: section?.unnumbered === true,
    }))
    .filter((section) => section.title.trim() || section.body.trim());
}

export function normaliseMeta(input) {
  const meta = {};
  for (const { key } of META_FIELDS) {
    const value = input?.[key];
    meta[key] = typeof value === 'string' ? value : (DEFAULT_META[key] ?? '');
  }
  meta.authors = normaliseAuthors(input?.authors);
  meta.sections = normaliseSections(input?.sections);
  if (typeof input?.template === 'string' && input.template) meta.template = input.template;
  return meta;
}

function renderAuthorBlocks(authors) {
  const blocks = authors.map((author) => ({
    name: inline(author.name) || 'Tanpa Nama',
    dept: inline(author.dept),
    institution: inline(author.institution),
    city: inline(author.city),
    email: inline(author.email),
  }));

  const journal = blocks
    .map((b) =>
      [
        `\\begin{tabular}[t]{@{}c@{}}${b.name}\\\\[0.4ex]`,
        b.dept ? `\\textit{${b.dept}}\\\\` : '',
        b.institution ? `\\textit{${b.institution}}\\\\` : '',
        b.city ? `${b.city}\\\\` : '',
        b.email ? `${b.email}` : '',
        '\\end{tabular}',
      ]
        .filter(Boolean)
        .join('\n'),
    )
    .join('\n\\and\n');

  const conference = blocks
    .map((b) =>
      [
        `\\IEEEauthorblockN{${b.name}}`,
        '\\IEEEauthorblockA{' +
          [
            b.dept ? `\\textit{${b.dept}} \\\\` : '',
            b.institution ? `\\textit{${b.institution}}\\\\` : '',
            b.city ? `${b.city} \\\\` : '',
            b.email,
          ]
            .filter(Boolean)
            .join('\n') +
          '}',
      ].join('\n'),
    )
    .join('\n\\and\n');

  const affiliation = (b) => [b.dept, b.institution, b.city].filter(Boolean).join(', ');
  const letter = (index) => String.fromCharCode(97 + index);

  const elsevier = blocks
    .map((b, i) =>
      [
        `\\author[a${i + 1}]{${b.name}}`,
        b.email ? `\\ead{${b.email}}` : '',
        `\\address[a${i + 1}]{${affiliation(b)}}`,
      ]
        .filter(Boolean)
        .join('\n'),
    )
    .join('\n');

  const llncs = blocks.map((b, i) => `${b.name}\\inst{${i + 1}}`).join(' \\and\n');
  const institutesllncs = blocks
    .map((b) => [affiliation(b), b.email ? `\\email{${b.email}}` : ''].filter(Boolean).join('\\\\\n'))
    .join(' \\and\n');

  const place = (b) => {
    const cut = b.city.lastIndexOf(',');
    return cut < 0 ? { city: b.city, country: '\\ ' } : { city: b.city.slice(0, cut).trim(), country: b.city.slice(cut + 1).trim() };
  };

  const acm = blocks
    .map((b) =>
      [
        `\\author{${b.name}}`,
        `\\affiliation{\\institution{${b.institution}}${b.dept ? `\\department{${b.dept}}` : ''}\\city{${place(b).city}}\\country{${place(b).country}}}`,
        b.email ? `\\email{${b.email}}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    )
    .join('\n');

  const mdpi = blocks.map((b, i) => `${b.name} $^{${i + 1}}$`).join(' and ');
  const addressmdpi = blocks
    .map((b, i) => `$^{${i + 1}}$ \\quad ${[affiliation(b), b.email].filter(Boolean).join('; ')}`)
    .join('\\\\\n');

  const tandf = blocks
    .map((b, i) => `\\name{${b.name}}\n\\affil{$^{${letter(i)}}$ ${[affiliation(b), b.email].filter(Boolean).join('; ')}}`)
    .join('\n');

  return {
    blockjournal: journal,
    blockconference: conference,
    blockelsevier: elsevier,
    llncs,
    institutesllncs,
    blockacm: acm,
    mdpi,
    addressmdpi,
    blocktandf: tandf,
  };
}

function keywordList(value) {
  return String(value ?? '')
    .split(/[,;]/)
    .map((word) => inline(word.replace(/\.$/, '')))
    .filter(Boolean);
}

export function renderMetaTex(meta) {
  const normalised = normaliseMeta(meta);
  const authors = normaliseAuthors(normalised.authors);
  const blocks = renderAuthorBlocks(authors);
  const firstAuthor = inline(authors[0]?.name) || 'Penulis';

  const lines = [
    '%% =====================================================================',
    '%% FILE INI DIBUAT OTOMATIS OLEH WebTex — JANGAN DIEDIT MANUAL.',
    '%% Sumbernya formulir "Data Artikel" (tersimpan sebagai meta.json).',
    '%% Perubahan manual di sini akan tertimpa setiap kali compile.',
    '%% =====================================================================',
    '',
  ];
  for (const { key } of META_FIELDS) {
    const body = key === 'abstract' ? latexParagraphs(normalised[key]) : inline(normalised[key]);
    lines.push(`\\providecommand{\\WEBTEX${key}}{${body}}`);
  }
  lines.push(`\\providecommand{\\WEBTEXfirstauthor}{${firstAuthor}}`);
  lines.push(`\\providecommand{\\WEBTEXauthorcount}{${authors.length}}`);
  const keywords = keywordList(normalised.keywords);
  lines.push(`\\providecommand{\\WEBTEXkeywordssep}{${keywords.join(' \\sep ')}}`);
  lines.push(`\\providecommand{\\WEBTEXkeywordsand}{${keywords.join(' \\and ')}}`);
  lines.push(`\\providecommand{\\WEBTEXkeywordssemi}{${keywords.join('; ')}}`);
  lines.push('');
  lines.push('%% Blok penulis siap pakai untuk tiap gaya template.');
  for (const [key, value] of Object.entries(blocks)) {
    lines.push(`\\providecommand{\\WEBTEXauthor${key}}{${value}}`);
    lines.push('');
  }
  return lines.join('\n');
}

export function renderSectionsTex(meta) {
  const normalised = normaliseMeta(meta);
  const lines = [
    '%% =====================================================================',
    '%% FILE INI DIBUAT OTOMATIS OLEH WebTex — JANGAN DIEDIT MANUAL.',
    '%% Sumbernya daftar bab di formulir "Data Artikel" (meta.json).',
    '%% =====================================================================',
    '',
  ];
  normalised.sections.forEach((section, index) => {
    const title = inline(section.title) || `Bagian ${index + 1}`;
    lines.push(`%% ---- Bab ${index + 1} ----`);
    const head = section.unnumbered ? '\\section*' : '\\section';
    lines.push(`${head}{${title}}`);
    const body = sanitizeSectionBody(section.body.trim());
    if (body) lines.push(body);
    lines.push('');
  });
  return lines.join('\n');
}

export function renderBibTex(allSources, options = {}) {
  const hasCite = /\\cite[a-zA-Z]*\s*[{[{]/.test(allSources);
  const lines = [
    '%% =====================================================================',
    '%% FILE INI DIBUAT OTOMATIS OLEH WebTex — JANGAN DIEDIT MANUAL.',
    '%% Bibliografi hanya dimuat kalau ada \\cite di dokumen.',
    '%% =====================================================================',
    '',
  ];
  if (options.inlineBib) {
    lines.push(options.inlineBib);
    lines.push('');
    return lines.join('\n');
  }
  if (hasCite) {
    lines.push('\\bibliographystyle{IEEEtran}');
    lines.push('\\bibliography{references}');
  } else {
    lines.push('%% Belum ada \\cite di dokumen, jadi daftar referensi tidak dimuat.');
    lines.push('%% Tulis sitasi seperti \\cite{contoh-jurnal} di salah satu bab,');
    lines.push('%% lalu compile lagi — daftar referensi akan muncul otomatis.');
  }
  lines.push('');
  return lines.join('\n');
}
