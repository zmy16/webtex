
import { IEEE_CONFERENCE_REFERENCES } from './ieee-conference-content.mjs';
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
  { key: 'runninghead', label: 'Running head (kiri)', type: 'text', hint: 'Nama jurnal atau header halaman. Dipakai template IEEE Journal dan Elsevier.' },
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

export function normaliseReferences(input) {
  const used = new Set();
  const list = [];
  for (const item of Array.isArray(input) ? input : []) {
    const text = typeof item?.text === 'string' ? item.text.replace(/\s*\n\s*/g, ' ').trim() : '';
    if (!text) continue;
    let key = typeof item?.key === 'string' && /^[A-Za-z0-9_:.-]{1,40}$/.test(item.key) ? item.key : '';
    for (let n = list.length + 1; !key || used.has(key); n += 1) key = `ref${n}`;
    used.add(key);
    list.push({ key, text });
  }
  return list;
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
  meta.references = Array.isArray(input?.references) ? normaliseReferences(input.references) : normaliseReferences(IEEE_CONFERENCE_REFERENCES);
  if (typeof input?.template === 'string' && input.template) meta.template = input.template;
  return meta;
}

const lines = (...parts) => parts.filter(Boolean).join('\n');
const affiliation = (b) => [b.dept, b.institution, b.city].filter(Boolean).join(', ');
const contact = (b) => [affiliation(b), b.email].filter(Boolean).join('; ');
const place = (b) => {
  const cut = b.city.lastIndexOf(',');
  return cut < 0 ? { city: b.city, country: '' } : { city: b.city.slice(0, cut).trim(), country: b.city.slice(cut + 1).trim() };
};

function nameList(blocks) {
  const names = blocks.map((b) => b.name);
  if (names.length < 2) return names[0];
  return `${names.slice(0, -1).join(', ')}${names.length > 2 ? ',' : ''} and ${names.at(-1)}`;
}

const AUTHOR_STYLES = [
  [
    'blockjournal',
    (blocks) =>
      blocks
        .map((b) =>
          lines(
            `\\begin{tabular}[t]{@{}c@{}}${b.name}\\\\[0.4ex]`,
            b.dept && `\\textit{${b.dept}}\\\\`,
            b.institution && `\\textit{${b.institution}}\\\\`,
            b.city && `${b.city}\\\\`,
            b.email,
            '\\end{tabular}',
          ),
        )
        .join('\n\\and\n'),
  ],
  [
    'blockconference',
    (blocks) =>
      blocks
        .map((b) =>
          [
            `\\IEEEauthorblockN{${b.name}}`,
            `\\IEEEauthorblockA{${lines(b.dept && `\\textit{${b.dept}} \\\\`, b.institution && `\\textit{${b.institution}}\\\\`, b.city && `${b.city} \\\\`, b.email)}}`,
          ].join('\n'),
        )
        .join('\n\\and\n'),
  ],
  ['journalnames', nameList],
  [
    'journalthanks',
    (blocks) =>
      blocks
        .filter((b) => affiliation(b))
        .map((b) => `${b.name} is with ${affiliation(b)}${b.email ? ` (e-mail: ${b.email})` : ''}.`)
        .join(' '),
  ],
  [
    'blockelsevier',
    (blocks) =>
      blocks
        .map((b) =>
          lines(
            `\\author{${b.name}}`,
            b.email && `\\ead{${b.email}}`,
            `\\affiliation{organization={${[b.dept, b.institution].filter(Boolean).join(', ')}}, city={${place(b).city}}, country={${place(b).country}}}`,
          ),
        )
        .join('\n'),
  ],
  ['llncs', (blocks) => blocks.map((b, i) => `${b.name}\\inst{${i + 1}}`).join(' \\and\n')],
  [
    'institutesllncs',
    (blocks) => blocks.map((b) => [affiliation(b), b.email ? `\\email{${b.email}}` : ''].filter(Boolean).join('\\\\\n')).join(' \\and\n'),
  ],
  [
    'blockacm',
    (blocks) =>
      blocks
        .map((b) =>
          lines(
            `\\author{${b.name}}`,
            `\\affiliation{\\institution{${b.institution}}${b.dept ? `\\department{${b.dept}}` : ''}\\city{${place(b).city}}\\country{${place(b).country || '\\ '}}}`,
            b.email && `\\email{${b.email}}`,
          ),
        )
        .join('\n'),
  ],
  ['mdpi', (blocks) => blocks.map((b, i) => `${b.name} $^{${i + 1}}$`).join(' and ')],
  ['addressmdpi', (blocks) => blocks.map((b, i) => `$^{${i + 1}}$ \\quad ${contact(b)}`).join('\\\\\n')],
  ['blocktandf', (blocks) => blocks.map((b, i) => `\\name{${b.name}}\n\\affil{$^{${String.fromCharCode(97 + i)}}$ ${contact(b)}}`).join('\n')],
];

function renderAuthorBlocks(authors) {
  const blocks = authors.map((author) => ({
    name: inline(author.name) || 'Tanpa Nama',
    dept: inline(author.dept),
    institution: inline(author.institution),
    city: inline(author.city),
    email: inline(author.email),
  }));
  return AUTHOR_STYLES.map(([key, render]) => [key, render(blocks)]);
}

const generatedHeader = (...about) => [
  '%% =====================================================================',
  '%% FILE INI DIBUAT OTOMATIS OLEH WebTex — JANGAN DIEDIT MANUAL.',
  ...about.map((line) => `%% ${line}`),
  '%% =====================================================================',
  '',
];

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

  const output = generatedHeader(
    'Sumbernya formulir "Data Artikel" (tersimpan sebagai meta.json).',
    'Perubahan manual di sini akan tertimpa setiap kali compile.',
  );
  const define = (name, body) => output.push(`\\providecommand{\\WEBTEX${name}}{${body}}`);
  for (const { key } of META_FIELDS) define(key, key === 'abstract' ? latexParagraphs(normalised[key]) : inline(normalised[key]));
  define('firstauthor', firstAuthor);
  define('authorcount', authors.length);
  const keywords = keywordList(normalised.keywords);
  define('keywordssep', keywords.join(' \\sep '));
  define('keywordsand', keywords.join(' \\and '));
  define('keywordssemi', keywords.join('; '));
  output.push('', '%% Blok penulis siap pakai untuk tiap gaya template.');
  for (const [key, value] of blocks) {
    define(`author${key}`, value);
    output.push('');
  }
  return output.join('\n');
}

export function renderSectionsTex(meta) {
  const normalised = normaliseMeta(meta);
  const output = generatedHeader('Sumbernya daftar bab di formulir "Data Artikel" (meta.json).');
  normalised.sections.forEach((section, index) => {
    const title = inline(section.title) || `Bagian ${index + 1}`;
    output.push(`%% ---- Bab ${index + 1} ----`, `${section.unnumbered ? '\\section*' : '\\section'}{${title}}`);
    const body = sanitizeSectionBody(section.body.trim());
    if (body) output.push(body);
    output.push('');
  });
  return output.join('\n');
}

function referenceTex(text) {
  return latexEscape(text)
    .replace(/"([^"]*)"/g, "``$1''")
    .replace(/\b(pp?\. ?\d+)-(\d+)/g, '$1--$2');
}

export function renderBibTex(meta) {
  const { references } = normaliseMeta(meta);
  const output = generatedHeader('Sumbernya bagian "Referensi" di formulir (meta.json).');
  if (references.length) {
    output.push(
      '\\begin{thebibliography}{00}',
      ...references.map(({ key, text }) => `\\bibitem{${key}} ${referenceTex(text)}`),
      '\\end{thebibliography}',
    );
  } else {
    output.push('%% Belum ada referensi.');
  }
  output.push('');
  return output.join('\n');
}
