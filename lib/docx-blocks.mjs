import { balanced } from './docx-inline.mjs';

const START = /^[ \t]*(?:\\begin\{(\w+\*?)\}|\\\[|\$\$|\\(subsection|subsubsection|paragraph)\*?(?=\{))/gm;
const LABEL = /\\label\{([^}]*)\}/g;
const ALIGNED_ENVIRONMENTS = new Set(['align', 'align*', 'alignat', 'alignat*', 'flalign', 'flalign*', 'gather', 'gather*', 'eqnarray', 'eqnarray*', 'IEEEeqnarray', 'IEEEeqnarray*']);
const EQUATION_ENVIRONMENTS = new Set(['equation', 'equation*', 'multline', 'multline*', 'displaymath', ...ALIGNED_ENVIRONMENTS]);
const TRANSPARENT_ENVIRONMENTS = new Set(['center', 'flushleft', 'flushright', 'quote', 'quotation', 'minipage', 'small', 'footnotesize', 'scriptsize', 'large', 'raggedright', 'sloppypar']);

const labelsOf = (text) => [...text.matchAll(LABEL)].map((match) => match[1]);
const withoutLabels = (text) => text.replace(LABEL, '');

export function findEnvironment(text, name, from) {
  const escaped = name.replace(/[*]/g, '\\*');
  const pattern = new RegExp(`\\\\(begin|end)\\{${escaped}\\}`, 'g');
  pattern.lastIndex = from;
  let depth = 1;
  let match;
  while ((match = pattern.exec(text))) {
    depth += match[1] === 'begin' ? 1 : -1;
    if (depth === 0) return { innerEnd: match.index, after: match.index + match[0].length };
  }
  return { innerEnd: text.length, after: text.length };
}

function captionOf(text) {
  const at = text.search(/\\caption\b/);
  if (at < 0) return '';
  let i = at + '\\caption'.length;
  if (text[i] === '*') i += 1;
  if (text[i] === '[') i = text.indexOf(']', i) + 1;
  while (/\s/.test(text[i] ?? '')) i += 1;
  return text[i] === '{' ? balanced(text, i).value : '';
}

function splitTop(text, separator) {
  const parts = [];
  let depth = 0;
  let last = 0;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '\\') {
      if (separator === '\\\\' && text[i + 1] === '\\' && depth === 0) {
        parts.push(text.slice(last, i));
        i += 1;
        const close = text.indexOf(']', i);
        if (text[i + 1] === '[' && close > 0) i = close;
        last = i + 1;
      } else {
        i += 1;
      }
    } else if (char === '{') depth += 1;
    else if (char === '}') depth -= 1;
    else if (char === separator && depth === 0) {
      parts.push(text.slice(last, i));
      last = i + 1;
    }
  }
  parts.push(text.slice(last));
  return parts;
}

function parseSpec(spec) {
  const columns = [];
  let bar = false;
  for (let i = 0; i < spec.length; i += 1) {
    const char = spec[i];
    if (char === '|') {
      if (columns.length) columns.at(-1).right = true;
      bar = true;
    } else if (char === '@' || char === '!') {
      i = balanced(spec, i + 1).end - 1;
    } else if (char === '*') {
      const count = balanced(spec, i + 1);
      const inner = balanced(spec, count.end);
      columns.push(...parseSpec(inner.value.repeat(Number(count.value) || 1)));
      i = inner.end - 1;
    } else if ('clrpmbX'.includes(char)) {
      if ('pmb'.includes(char) && spec[i + 1] === '{') i = balanced(spec, i + 1).end - 1;
      columns.push({ align: { c: 'center', r: 'right' }[char] ?? 'left', left: bar, right: false });
      bar = false;
    }
  }
  return columns;
}

function parseTabular(spec, content) {
  const columns = parseSpec(spec);
  const rows = [];
  let pendingBottom = false;
  for (const segment of splitTop(content, '\\\\')) {
    let text = segment;
    let top = null;
    for (;;) {
      const rule = /^\s*\\(hline|toprule|midrule|bottomrule|cline\{(\d+)-(\d+)\})/.exec(text);
      if (!rule) break;
      text = text.slice(rule[0].length);
      if (rule[2]) {
        top = top instanceof Set ? top : new Set();
        for (let c = Number(rule[2]); c <= Number(rule[3]); c += 1) top.add(c);
      } else top = 'all';
    }
    if (!text.trim()) {
      if (top === 'all' && rows.length) pendingBottom = true;
      continue;
    }
    const cells = [];
    let column = 1;
    for (const raw of splitTop(text, '&')) {
      const cell = raw.trim();
      const multi = /^\\multicolumn\{(\d+)\}\{([^}]*)\}\s*(?=\{)/.exec(cell);
      if (multi) {
        const own = parseSpec(multi[2])[0] ?? { align: 'center', left: false, right: false };
        const span = Number(multi[1]);
        cells.push({ text: balanced(cell, multi[0].length).value, span, start: column, ...own });
        column += span;
      } else {
        const own = columns[column - 1] ?? { align: 'left', left: false, right: false };
        cells.push({ text: cell, span: 1, start: column, ...own });
        column += 1;
      }
    }
    rows.push({ cells, top, bottom: false });
  }
  if (pendingBottom && rows.length) rows.at(-1).bottom = true;
  return { rows, width: Math.max(columns.length, ...rows.map((row) => row.cells.reduce((sum, cell) => sum + cell.span, 0))) };
}

function parseTable(inner) {
  const begin = /\\begin\{(tabular\*?|tabularx|tabulary)\}/.exec(inner);
  let grid = null;
  if (begin) {
    let i = begin.index + begin[0].length;
    if (begin[1] !== 'tabular' && inner[i] === '{') i = balanced(inner, i).end;
    if (inner[i] === '[') i = inner.indexOf(']', i) + 1;
    const spec = balanced(inner, i);
    const { innerEnd } = findEnvironment(inner, begin[1], spec.end);
    grid = parseTabular(spec.value, inner.slice(spec.end, innerEnd));
  }
  return { type: 'table', caption: captionOf(inner), labels: labelsOf(inner), grid };
}

function parseEquation(name, inner) {
  const labels = labelsOf(inner);
  const body = withoutLabels(inner);
  const starred = name.endsWith('*');
  const pieces = ALIGNED_ENVIRONMENTS.has(name) ? splitTop(body, '\\\\') : [body];
  const rows = pieces
    .filter((piece) => piece.trim())
    .map((piece) => ({
      math: ALIGNED_ENVIRONMENTS.has(name) ? piece.replace(/&/g, ' ') : piece,
      numbered: !starred && name !== 'displaymath' && !/\\(nonumber|notag)/.test(piece),
    }));
  if (rows.length) rows[0].labels = labels;
  return { type: 'equation', rows };
}

function parseList(name, inner) {
  const pattern = /\\item\b|\\(begin|end)\{(?:itemize|enumerate|description)\}/g;
  const starts = [];
  let depth = 0;
  let match;
  while ((match = pattern.exec(inner))) {
    if (match[1] === 'begin') depth += 1;
    else if (match[1] === 'end') depth -= 1;
    else if (depth === 0) starts.push({ at: match.index, from: match.index + match[0].length });
  }
  const items = starts.map((start, index) => {
    const end = starts[index + 1]?.at ?? inner.length;
    let text = inner.slice(start.from, end);
    let term = '';
    const optional = /^\s*\[([^\]]*)\]/.exec(text);
    if (optional) {
      term = optional[1];
      text = text.slice(optional[0].length);
    }
    return { term, blocks: parseBlocks(text) };
  });
  return { type: 'list', ordered: name === 'enumerate', items };
}

function parseFigure(inner) {
  const graphics = [...inner.matchAll(/\\includegraphics\s*(?:\[([^\]]*)\])?\s*\{([^}]*)\}/g)].map((match) => ({
    options: match[1] ?? '',
    file: match[2].trim(),
  }));
  return { type: 'figure', graphics, caption: captionOf(inner), labels: labelsOf(inner) };
}

function parseEnvironment(name, inner) {
  if (name === 'itemize' || name === 'enumerate' || name === 'description') return [parseList(name, inner)];
  if (EQUATION_ENVIRONMENTS.has(name)) return [parseEquation(name, inner)];
  if (name === 'table' || name === 'table*' || /^tabular/.test(name)) {
    return [parseTable(/^tabular/.test(name) ? `\\begin{${name}}${inner}\\end{${name}}` : inner)];
  }
  if (name === 'figure' || name === 'figure*') return [parseFigure(inner)];
  if (name === 'verbatim' || name === 'verbatim*' || name === 'lstlisting') return [{ type: 'code', text: inner.replace(/^\n|\n$/g, '') }];
  if (TRANSPARENT_ENVIRONMENTS.has(name)) return parseBlocks(inner);
  return [{ type: 'note', text: `[${name}: tidak didukung di Word]` }];
}

export function parseBlocks(source) {
  const text = String(source ?? '').replace(/\r\n/g, '\n');
  const blocks = [];
  let runIn = null;
  let i = 0;

  const addParagraphs = (chunk) => {
    for (const piece of chunk.split(/\n[ \t]*\n/)) {
      const labels = labelsOf(piece);
      const rest = withoutLabels(piece).trim();
      if (labels.length) blocks.push({ type: 'label', labels });
      if (!rest) continue;
      blocks.push({ type: 'para', text: rest, runIn });
      runIn = null;
    }
  };

  while (i < text.length) {
    START.lastIndex = i;
    const match = START.exec(text);
    addParagraphs(text.slice(i, match ? match.index : text.length));
    if (!match) break;
    const opener = match[0].trimStart();
    const openAt = match.index + match[0].length - opener.length;

    if (match[1]) {
      const start = openAt + opener.length;
      const { innerEnd, after } = findEnvironment(text, match[1], start);
      blocks.push(...parseEnvironment(match[1], text.slice(start, innerEnd)));
      i = after;
    } else if (opener === '\\[' || opener === '$$') {
      const closer = opener === '$$' ? '$$' : '\\]';
      const start = openAt + opener.length;
      const end = text.indexOf(closer, start);
      const stop = end < 0 ? text.length : end;
      blocks.push({ type: 'equation', rows: [{ math: text.slice(start, stop), numbered: false }] });
      i = end < 0 ? text.length : end + closer.length;
    } else {
      const kind = match[2];
      const braceAt = text.indexOf('{', openAt);
      const heading = balanced(text, braceAt);
      let after = heading.end;
      const trailing = /^(\s*\\label\{[^}]*\})+/.exec(text.slice(after));
      const labels = trailing ? labelsOf(trailing[0]) : [];
      if (trailing) after += trailing[0].length;
      if (kind === 'paragraph') {
        runIn = heading.value;
      } else {
        blocks.push({ type: 'heading', level: kind === 'subsection' ? 2 : 3, title: heading.value, labels });
      }
      i = after;
    }
  }
  if (runIn !== null) blocks.push({ type: 'para', text: '', runIn });
  return blocks;
}
