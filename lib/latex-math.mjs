const SYMBOLS = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ϵ', varepsilon: 'ε', zeta: 'ζ', eta: 'η',
  theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π',
  varpi: 'ϖ', rho: 'ρ', varrho: 'ϱ', sigma: 'σ', varsigma: 'ς', tau: 'τ', upsilon: 'υ', phi: 'ϕ',
  varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω', Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ',
  Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ', Upsilon: 'Υ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
  times: '×', cdot: '⋅', pm: '±', mp: '∓', div: '÷', leq: '≤', le: '≤', geq: '≥', ge: '≥',
  neq: '≠', ne: '≠', approx: '≈', equiv: '≡', sim: '∼', simeq: '≃', propto: '∝', infty: '∞',
  partial: '∂', nabla: '∇', in: '∈', notin: '∉', ni: '∋', subset: '⊂', subseteq: '⊆', supset: '⊃',
  supseteq: '⊇', cup: '∪', cap: '∩', forall: '∀', exists: '∃', emptyset: '∅', varnothing: '∅',
  rightarrow: '→', to: '→', leftarrow: '←', gets: '←', leftrightarrow: '↔', Rightarrow: '⇒',
  Leftarrow: '⇐', Leftrightarrow: '⇔', implies: '⇒', iff: '⇔', mapsto: '↦', uparrow: '↑',
  downarrow: '↓', ldots: '…', dots: '…', cdots: '⋯', vdots: '⋮', ddots: '⋱', circ: '∘',
  bullet: '∙', ast: '∗', star: '⋆', prime: '′', angle: '∠', perp: '⊥', parallel: '∥', ll: '≪',
  gg: '≫', oplus: '⊕', otimes: '⊗', land: '∧', wedge: '∧', lor: '∨', vee: '∨', neg: '¬',
  lnot: '¬', hbar: 'ℏ', ell: 'ℓ', Re: 'ℜ', Im: 'ℑ', aleph: 'ℵ', degree: '°', langle: '⟨',
  rangle: '⟩', lbrace: '{', rbrace: '}', '{': '{', '}': '}', '|': '‖', '%': '%', '&': '&',
  '$': '$', '#': '#', '_': '_', sqcup: '⊔', setminus: '∖', top: '⊤', bot: '⊥', therefore: '∴',
  mid: '∣', nmid: '∤', vert: '|', lvert: '|', rvert: '|', lVert: '‖', rVert: '‖', colon: ':', lfloor: '⌊', rfloor: '⌋', lceil: '⌈', rceil: '⌉',
  lbrack: '[', rbrack: ']', dagger: '†', ddagger: '‡', because: '∵', cong: '≅', wp: '℘', leqslant: '⩽', geqslant: '⩾', lesssim: '≲', gtrsim: '≳',
  uplus: '⊎', sqcap: '⊓', triangle: '△', square: '□', surd: '√', cdotp: '⋅', mathbin: '', complement: '∁', Box: '□', blacksquare: '■',
};

const SPACES = { ',': '\u2009', ';': '\u2005', ':': '\u2005', ' ': ' ', quad: '\u2003', qquad: '\u2003\u2003', '!': '' };
const NARY = { sum: '∑', prod: '∏', int: '∫', iint: '∬', iiint: '∭', oint: '∮', bigcup: '⋃', bigcap: '⋂', coprod: '∐' };
const FUNCS = new Set(['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'log', 'ln', 'lg', 'exp', 'lim', 'limsup', 'liminf', 'max', 'min', 'sup', 'inf', 'det', 'dim', 'ker', 'gcd', 'deg', 'arg', 'Pr', 'mod']);
const LIMIT_FUNCS = new Set(['lim', 'limsup', 'liminf', 'max', 'min', 'sup', 'inf']);
const ACCENTS = { hat: '\u0302', widehat: '\u0302', tilde: '\u0303', widetilde: '\u0303', vec: '\u20D7', dot: '\u0307', ddot: '\u0308', check: '\u030C', acute: '\u0301', grave: '\u0300', breve: '\u0306' };
const STYLES = { mathrm: 'p', operatorname: 'p', mathbf: 'b', boldsymbol: 'bi', bm: 'bi', mathit: 'i', mathsf: 'p', mathtt: 'p', mathcal: 'p', mathscr: 'p', mathbb: 'p', mathfrak: 'p', text: 'nor', textrm: 'nor', textit: 'nor', textbf: 'nor', mbox: 'nor' };
const BLACKBOARD = { R: 'ℝ', N: 'ℕ', Z: 'ℤ', Q: 'ℚ', C: 'ℂ', P: 'ℙ', E: '𝔼' };
const MATRIX_DELIMS = { pmatrix: ['(', ')'], bmatrix: ['[', ']'], Bmatrix: ['{', '}'], vmatrix: ['|', '|'], Vmatrix: ['‖', '‖'], matrix: ['', ''], smallmatrix: ['', ''] };
const ALIGN_ENVS = new Set(['aligned', 'align', 'align*', 'split', 'gathered', 'array', 'alignedat', 'eqnarray', 'eqnarray*']);
const IGNORED_WITH_ARG = new Set(['label', 'tag', 'vspace', 'hspace', 'color']);
const IGNORED = new Set(['nonumber', 'notag', 'displaystyle', 'textstyle', 'scriptstyle', 'limits', 'nolimits', 'big', 'Big', 'bigg', 'Bigg', 'bigl', 'bigr', 'Bigl', 'Bigr']);

const xml = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const MATH_FONT = '<w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/>';
const TEXT_FONT = '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/>';

const run = (text, style = '') => {
  const props = style === 'nor' ? '<m:rPr><m:nor/></m:rPr>' : style ? `<m:rPr><m:sty m:val="${style}"/></m:rPr>` : '';
  const font = style === 'nor' ? TEXT_FONT : MATH_FONT;
  return `<m:r>${props}<w:rPr>${font}</w:rPr><m:t xml:space="preserve">${xml(text)}</m:t></m:r>`;
};

const filled = (content) => content || run('\u200b');
const el = (tag, content) => `<m:${tag}>${filled(content)}</m:${tag}>`;

function tokenize(source) {
  const tokens = [];
  const pattern = /\\([A-Za-z]+\*?|[^A-Za-z])|(\s+)|([^])/gy;
  let match;
  while ((match = pattern.exec(source))) {
    if (match[1] !== undefined) tokens.push({ cmd: match[1] });
    else if (match[2] !== undefined) tokens.push({ space: true });
    else tokens.push({ ch: match[3] });
  }
  return tokens;
}

export function mathToOmml(source) {
  const tokens = tokenize(source);
  let pos = 0;

  const skipSpace = () => {
    while (tokens[pos]?.space) pos += 1;
  };
  const isCh = (value) => tokens[pos]?.ch === value;
  const isCmd = (value) => tokens[pos]?.cmd === value;

  function rawGroup() {
    skipSpace();
    if (!isCh('{')) {
      const token = tokens[pos++];
      return token ? (token.ch ?? SYMBOLS[token.cmd] ?? token.cmd) : '';
    }
    pos += 1;
    let depth = 1;
    let text = '';
    while (pos < tokens.length) {
      const token = tokens[pos++];
      if (token.ch === '{') depth += 1;
      else if (token.ch === '}') {
        depth -= 1;
        if (depth === 0) break;
      } else if (token.space) text += ' ';
      else if (token.ch !== undefined) text += token.ch;
      else text += SYMBOLS[token.cmd] ?? SPACES[token.cmd] ?? '';
    }
    return text;
  }

  function atomArg() {
    skipSpace();
    if (isCh('{')) {
      pos += 1;
      const inner = sequence(() => isCh('}'));
      pos += 1;
      return inner;
    }
    return core(() => true);
  }

  function delimiter() {
    skipSpace();
    const token = tokens[pos++];
    if (!token) return '';
    if (token.ch === '.') return '';
    if (token.ch !== undefined) return token.ch;
    return SYMBOLS[token.cmd] ?? '';
  }

  function delimited(open, close, inner) {
    return `<m:d><m:dPr><m:begChr m:val="${xml(open)}"/><m:endChr m:val="${xml(close)}"/></m:dPr>${el('e', inner)}</m:d>`;
  }

  function rows() {
    const result = [[]];
    let cell = '';
    const stop = () => isCmd('end') || pos >= tokens.length;
    while (!stop()) {
      if (isCh('&')) {
        pos += 1;
        result.at(-1).push(cell);
        cell = '';
      } else if (isCmd('\\')) {
        pos += 1;
        result.at(-1).push(cell);
        result.push([]);
        cell = '';
      } else {
        cell += sequence(() => stop() || isCh('&') || isCmd('\\'));
      }
    }
    if (isCmd('end')) {
      pos += 1;
      rawGroup();
    }
    result.at(-1).push(cell);
    if (result.length > 1 && result.at(-1).every((item) => !item)) result.pop();
    return result;
  }

  function environment() {
    const name = rawGroup();
    skipSpace();
    if ((name === 'array' || name === 'alignedat') && isCh('{')) rawGroup();
    if (MATRIX_DELIMS[name]) {
      const matrix = rows();
      const width = Math.max(...matrix.map((row) => row.length));
      const body = matrix
        .map((row) => `<m:mr>${Array.from({ length: width }, (_, index) => el('e', row[index])).join('')}</m:mr>`)
        .join('');
      const grid = `<m:m><m:mPr><m:mcs><m:mc><m:mcPr><m:count m:val="${width}"/><m:mcJc m:val="center"/></m:mcPr></m:mc></m:mcs></m:mPr>${body}</m:m>`;
      const [open, close] = MATRIX_DELIMS[name];
      return open || close ? delimited(open, close, grid) : grid;
    }
    const lines = rows().map((row) => row.join(''));
    const array = `<m:eqArr>${lines.map((line) => el('e', line)).join('')}</m:eqArr>`;
    if (name === 'cases') return delimited('{', '', array);
    if (ALIGN_ENVS.has(name)) return array;
    return lines.join('');
  }

  function scripts(base) {
    let sub = '';
    let sup = '';
    for (;;) {
      skipSpace();
      if (isCh('_')) {
        pos += 1;
        sub = atomArg();
      } else if (isCh('^')) {
        pos += 1;
        sup = atomArg();
      } else if (isCh("'")) {
        pos += 1;
        sup += run('′');
      } else break;
    }
    if (!sub && !sup) return base;
    const b = el('e', base);
    if (sub && sup) return `<m:sSubSup>${b}${el('sub', sub)}${el('sup', sup)}</m:sSubSup>`;
    if (sub) return `<m:sSub>${b}${el('sub', sub)}</m:sSub>`;
    return `<m:sSup>${b}${el('sup', sup)}</m:sSup>`;
  }

  function nary(symbol, stop) {
    let sub = '';
    let sup = '';
    for (;;) {
      skipSpace();
      if (isCh('_')) {
        pos += 1;
        sub = atomArg();
      } else if (isCh('^')) {
        pos += 1;
        sup = atomArg();
      } else break;
    }
    const operand = sequence(stop);
    const props = `<m:naryPr><m:chr m:val="${symbol}"/><m:limLoc m:val="${symbol === '∫' ? 'subSup' : 'undOvr'}"/>${sub ? '' : '<m:subHide m:val="1"/>'}${sup ? '' : '<m:supHide m:val="1"/>'}</m:naryPr>`;
    return `<m:nary>${props}${el('sub', sub)}${el('sup', sup)}${el('e', operand)}</m:nary>`;
  }

  function command(name, stop) {
    if (name === 'frac' || name === 'dfrac' || name === 'tfrac') {
      const numerator = atomArg();
      const denominator = atomArg();
      return `<m:f>${el('num', numerator)}${el('den', denominator)}</m:f>`;
    }
    if (name === 'sqrt') {
      skipSpace();
      let degree = '';
      if (isCh('[')) {
        pos += 1;
        degree = sequence(() => isCh(']'));
        pos += 1;
      }
      const radicand = atomArg();
      const props = degree ? '' : '<m:radPr><m:degHide m:val="1"/></m:radPr>';
      return `<m:rad>${props}${degree ? el('deg', degree) : '<m:deg/>'}${el('e', radicand)}</m:rad>`;
    }
    if (name === 'left') {
      const open = delimiter();
      const inner = sequence(() => isCmd('right') || pos >= tokens.length);
      let close = '';
      if (isCmd('right')) {
        pos += 1;
        close = delimiter();
      }
      return delimited(open, close, inner);
    }
    if (name === 'begin') return environment();
    if (name === 'overline' || name === 'bar') return `<m:bar><m:barPr><m:pos m:val="top"/></m:barPr>${el('e', atomArg())}</m:bar>`;
    if (name === 'underline') return `<m:bar><m:barPr><m:pos m:val="bot"/></m:barPr>${el('e', atomArg())}</m:bar>`;
    if (ACCENTS[name]) return `<m:acc><m:accPr><m:chr m:val="${ACCENTS[name]}"/></m:accPr>${el('e', atomArg())}</m:acc>`;
    if (NARY[name]) return nary(NARY[name], stop);
    if (name === 'mathbb') {
      const letters = rawGroup();
      return run([...letters].map((letter) => BLACKBOARD[letter] ?? letter).join(''), 'p');
    }
    if (STYLES[name]) return run(rawGroup(), STYLES[name]);
    if (FUNCS.has(name)) {
      const base = run(name, 'p');
      skipSpace();
      if (LIMIT_FUNCS.has(name) && isCh('_')) {
        pos += 1;
        return `<m:limLow>${el('e', base)}${el('lim', atomArg())}</m:limLow>`;
      }
      return base;
    }
    if (name in SPACES) return SPACES[name] ? run(SPACES[name]) : '';
    if (IGNORED.has(name)) return '';
    if (IGNORED_WITH_ARG.has(name)) {
      rawGroup();
      return '';
    }
    if (name === 'substack') return rawGroup();
    if (SYMBOLS[name]) return run(SYMBOLS[name], 'p');
    return run(name, 'p');
  }

  function core(stop) {
    const token = tokens[pos++];
    if (token.space) return '';
    if (token.cmd !== undefined) return command(token.cmd, stop);
    if (token.ch === '{') {
      const inner = sequence(() => isCh('}'));
      pos += 1;
      return inner;
    }
    if (token.ch === '&') return '';
    if (token.ch === '^' || token.ch === '_') {
      pos -= 1;
      return run('\u200b');
    }
    return run(token.ch);
  }

  function atom(stop) {
    return scripts(core(stop));
  }
  function sequence(stop) {
    let out = '';
    while (pos < tokens.length && !stop()) out += atom(stop);
    return out;
  }

  return sequence(() => false);
}
