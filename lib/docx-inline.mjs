import { mathToOmml } from './latex-math.mjs';

export const xml = (text) =>
  String(text)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export function rPr(format = {}) {
  const parts = [];
  if (format.mono) parts.push('<w:rFonts w:ascii="Courier New" w:hAnsi="Courier New" w:cs="Courier New"/>');
  if (format.b) parts.push('<w:b/>');
  if (format.i) parts.push('<w:i/>');
  if (format.sc) parts.push('<w:smallCaps/>');
  if (format.sz) parts.push(`<w:sz w:val="${format.sz}"/><w:szCs w:val="${format.sz}"/>`);
  if (format.u) parts.push('<w:u w:val="single"/>');
  if (format.sup) parts.push('<w:vertAlign w:val="superscript"/>');
  if (format.sub) parts.push('<w:vertAlign w:val="subscript"/>');
  return parts.length ? `<w:rPr>${parts.join('')}</w:rPr>` : '';
}

export const run = (text, format) =>
  text ? `<w:r>${rPr(format)}<w:t xml:space="preserve">${xml(text)}</w:t></w:r>` : '';

export const LINE_BREAK = '<w:r><w:br/></w:r>';

export const plain = (text) =>
  String(text ?? '')
    .replace(/---/g, '—')
    .replace(/--/g, '–')
    .replace(/``/g, '“')
    .replace(/''/g, '”')
    .replace(/~/g, '\u00a0');

export function balanced(source, start) {
  let depth = 0;
  for (let i = start; i < source.length; i += 1) {
    const char = source[i];
    if (char === '\\') {
      i += 1;
    } else if (char === '{') {
      depth += 1;
    } else if (char === '}') {
      depth -= 1;
      if (depth === 0) return { value: source.slice(start + 1, i), end: i + 1 };
    }
  }
  return { value: source.slice(start + 1), end: source.length };
}

const TEXT_SYMBOLS = {
  LaTeX: 'LaTeX', TeX: 'TeX', BibTeX: 'BibTeX', ldots: '…', dots: '…', textellipsis: '…',
  textemdash: '—', textendash: '–', textbackslash: '\\', textasciicircum: '^', textasciitilde: '~',
  textunderscore: '_', copyright: '©', textregistered: '®', texttrademark: '™', textdegree: '°',
  textbullet: '•', S: '§', P: '¶', dag: '†', ddag: '‡', pounds: '£', ss: 'ß', o: 'ø', O: 'Ø',
  aa: 'å', AA: 'Å', ae: 'æ', AE: 'Æ', oe: 'œ', OE: 'Œ', textquoteright: '’', textquoteleft: '‘',
  textquotedblleft: '“', textquotedblright: '”', textbar: '|', '&': '&', '%': '%', $: '$', '#': '#',
  _: '_', '{': '{', '}': '}', ' ': ' ', ',': '\u2009', ';': '\u2005', ':': '\u2005',
};
const ACCENT_MARKS = { "'": '\u0301', '`': '\u0300', '^': '\u0302', '"': '\u0308', '~': '\u0303', '=': '\u0304', '.': '\u0307', c: '\u0327', v: '\u030C', u: '\u0306', H: '\u030B' };
const SWITCHES = { bf: { b: true }, bfseries: { b: true }, it: { i: true }, itshape: { i: true }, em: { i: true }, sl: { i: true }, tt: { mono: true }, ttfamily: { mono: true }, sc: { sc: true }, scshape: { sc: true } };
const RESETS = new Set(['rm', 'normalfont', 'upshape', 'mdseries', 'rmfamily']);
const WRAPPERS = {
  textbf: { b: true }, textit: { i: true }, emph: { i: true }, textsl: { i: true }, texttt: { mono: true },
  textsc: { sc: true }, underline: { u: true }, textsuperscript: { sup: true }, textsubscript: { sub: true },
  textrm: {}, textnormal: {}, text: {}, mbox: {}, hbox: {}, textup: {}, textmd: {}, mathrm: {}, url: { mono: true },
};
const DROPPED_WITH_ARG = new Set(['label', 'thanks', 'vspace', 'hspace', 'vskip', 'hskip', 'color', 'setlength', 'pagestyle', 'thispagestyle']);
const SUPERSCRIPT_ONLY = /^\s*([\^_])\s*(?:\{([^{}]*)\}|(\\[A-Za-z]+|[^]))\s*$/;

export function inlineRuns(source, ctx, base = {}) {
  const src = String(source ?? '').trim();
  let i = 0;
  let spaced = true;

  const skipSpaces = () => {
    while (i < src.length && /\s/.test(src[i])) i += 1;
  };

  const readArg = () => {
    skipSpaces();
    if (src[i] === '{') {
      const { value, end } = balanced(src, i);
      i = end;
      return value;
    }
    const token = /\\[A-Za-z]+|\\.|[^]/y;
    token.lastIndex = i;
    const hit = token.exec(src);
    i += hit ? hit[0].length : 1;
    return hit ? hit[0] : '';
  };

  const readOptional = () => {
    if (src[i] !== '[') return null;
    const end = src.indexOf(']', i);
    if (end < 0) return null;
    const value = src.slice(i + 1, end);
    i = end + 1;
    return value;
  };

  const citeNumbers = (keys) =>
    keys
      .split(',')
      .map((key) => ctx.cites.get(key.trim()))
      .map((number) => `[${number ?? '?'}]`)
      .join(', ');

  const mathRuns = (body, format) => {
    const lone = SUPERSCRIPT_ONLY.exec(body);
    if (lone) {
      const marker = lone[1] === '^' ? { sup: true } : { sub: true };
      return inlineRuns(lone[2] ?? lone[3], ctx, { ...format, ...marker });
    }
    return `<m:oMath>${mathToOmml(body)}</m:oMath>`;
  };

  function parse(format, nested) {
    let out = '';
    let buf = '';
    const flush = () => {
      out += run(buf, format);
      buf = '';
    };
    const emit = (text) => {
      buf += text;
      spaced = false;
    };

    while (i < src.length) {
      const char = src[i];

      if (char === '}') {
        if (nested) break;
        i += 1;
        continue;
      }
      if (char === '{') {
        i += 1;
        flush();
        out += parse({ ...format }, true);
        i += 1;
        continue;
      }
      if (char === '%') {
        const end = src.indexOf('\n', i);
        i = end < 0 ? src.length : end + 1;
        continue;
      }
      if (/\s/.test(char)) {
        if (!spaced) {
          buf += ' ';
          spaced = true;
        }
        i += 1;
        continue;
      }
      if (char === '$') {
        flush();
        const open = src[i + 1] === '$' ? 2 : 1;
        let end = i + open;
        while (end < src.length && !(src[end] === '$' && src[end - 1] !== '\\')) end += 1;
        out += mathRuns(src.slice(i + open, end), format);
        i = end + open;
        spaced = false;
        continue;
      }
      if (char === '~') {
        emit('\u00a0');
        i += 1;
        continue;
      }
      if (char === '-') {
        const dashes = /^-{1,3}/.exec(src.slice(i))[0].length;
        emit(['-', '–', '—'][dashes - 1]);
        i += dashes;
        continue;
      }
      if (char === '`') {
        const double = src[i + 1] === '`';
        emit(double ? '“' : '‘');
        i += double ? 2 : 1;
        continue;
      }
      if (char === "'") {
        const double = src[i + 1] === "'";
        emit(double ? '”' : '’');
        i += double ? 2 : 1;
        continue;
      }
      if (char !== '\\') {
        emit(char);
        i += 1;
        continue;
      }

      const word = /\\([A-Za-z]+)\*?/y;
      word.lastIndex = i;
      const hit = word.exec(src);

      if (!hit) {
        const symbol = src[i + 1] ?? '';
        i += 2;
        if (symbol === '\\') {
          readOptional();
          flush();
          out += LINE_BREAK;
          spaced = true;
        } else if (symbol === '(') {
          flush();
          const end = src.indexOf('\\)', i);
          out += mathRuns(src.slice(i, end < 0 ? src.length : end), format);
          i = end < 0 ? src.length : end + 2;
          spaced = false;
        } else if (ACCENT_MARKS[symbol]) {
          const letter = readArg();
          emit(`${letter}${ACCENT_MARKS[symbol]}`.normalize('NFC'));
        } else {
          emit(TEXT_SYMBOLS[symbol] ?? '');
        }
        continue;
      }

      const name = hit[1];
      i += hit[0].length;

      if (ACCENT_MARKS[name] && name.length === 1) {
        emit(`${readArg()}${ACCENT_MARKS[name]}`.normalize('NFC'));
        skipSpaces();
        continue;
      }
      if (name in TEXT_SYMBOLS) {
        emit(TEXT_SYMBOLS[name]);
        if (src[i] === '{' && src[i + 1] === '}') i += 2;
        skipSpaces();
        continue;
      }
      if (name in SWITCHES) {
        flush();
        Object.assign(format, SWITCHES[name]);
        skipSpaces();
        continue;
      }
      if (RESETS.has(name)) {
        flush();
        format.b = false;
        format.i = false;
        format.mono = false;
        format.sc = false;
        skipSpaces();
        continue;
      }

      flush();
      if (name in WRAPPERS) {
        out += inlineRuns(readArg(), ctx, { ...format, ...WRAPPERS[name] });
        spaced = false;
      } else if (name === 'cite') {
        readOptional();
        out += run(citeNumbers(readArg()), format);
        spaced = false;
      } else if (name === 'ref' || name === 'autoref' || name === 'cref' || name === 'pageref') {
        out += run(ctx.refs.get(readArg().trim()) ?? '??', format);
        spaced = false;
      } else if (name === 'eqref') {
        out += run(`(${ctx.refs.get(readArg().trim()) ?? '??'})`, format);
        spaced = false;
      } else if (name === 'footnote') {
        out += run(' (', format) + inlineRuns(readArg(), ctx, format) + run(')', format);
        spaced = false;
      } else if (name === 'textcolor' || name === 'href') {
        readArg();
        out += inlineRuns(readArg(), ctx, format);
        spaced = false;
      } else if (name === 'verb') {
        const delimiter = src[i];
        const end = src.indexOf(delimiter, i + 1);
        out += run(src.slice(i + 1, end < 0 ? src.length : end), { ...format, mono: true });
        i = end < 0 ? src.length : end + 1;
        spaced = false;
      } else if (name === 'newline' || name === 'linebreak') {
        out += LINE_BREAK;
        spaced = true;
      } else if (DROPPED_WITH_ARG.has(name)) {
        readArg();
      } else if (src[i] === '{') {
        out += inlineRuns(readArg(), ctx, format);
        spaced = false;
      } else {
        skipSpaces();
      }
    }
    flush();
    return out;
  }

  return parse({ ...base }, false);
}
