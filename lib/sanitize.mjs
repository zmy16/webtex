
const RAW_ENVIRONMENTS = new Set([
  'tabular', 'tabular*', 'tabularx', 'tabulary', 'longtable', 'array',
  'matrix', 'pmatrix', 'bmatrix', 'vmatrix', 'Vmatrix', 'smallmatrix',
  'align', 'align*', 'aligned', 'alignat', 'alignat*', 'flalign', 'flalign*',
  'eqnarray', 'eqnarray*', 'split', 'cases', 'gathered',
  'verbatim', 'verbatim*', 'Verbatim', 'lstlisting', 'minted', 'comment',
  'tikzpicture', 'picture', 'pspicture',
]);

const MATH_ENVIRONMENTS = new Set([
  'equation', 'equation*', 'displaymath', 'math', 'gather', 'gather*',
  'multline', 'multline*', 'IEEEeqnarray', 'IEEEeqnarray*',
]);

export function sanitizeSectionBody(text) {
  const src = String(text ?? '');
  let out = '';
  let i = 0;

  const envStack = [];
  let mathMode = null;

  const inRawEnv = () => envStack.some((name) => RAW_ENVIRONMENTS.has(name));
  const inMathEnv = () => envStack.some((name) => MATH_ENVIRONMENTS.has(name));
  const escapeAmp = () => !inRawEnv();
  const escapeOther = () => !inRawEnv() && !inMathEnv() && mathMode === null;

  const ESCAPE = { '&': '\\&', '%': '\\%', '#': '\\#', _: '\\_' };

  while (i < src.length) {
    const ch = src[i];

    if (ch === '\\') {
      const rest = src.slice(i);

      const envMatch = /^\\(begin|end)\s*\{([^}]*)\}/.exec(rest);
      if (envMatch) {
        const [, kind, name] = envMatch;
        if (kind === 'begin') envStack.push(name);
        else {
          const at = envStack.lastIndexOf(name);
          if (at >= 0) envStack.splice(at, 1);
        }
        out += envMatch[0];
        i += envMatch[0].length;
        continue;
      }

      if (rest.startsWith('\\[')) {
        mathMode = mathMode === '\\[' ? null : '\\[';
        out += '\\[';
        i += 2;
        continue;
      }
      if (rest.startsWith('\\(')) {
        mathMode = mathMode === '\\(' ? null : '\\(';
        out += '\\(';
        i += 2;
        continue;
      }
      if (rest.startsWith('\\]')) {
        if (mathMode === '\\[') mathMode = null;
        out += '\\]';
        i += 2;
        continue;
      }
      if (rest.startsWith('\\)')) {
        if (mathMode === '\\(') mathMode = null;
        out += '\\)';
        i += 2;
        continue;
      }

      const cmd = /^\\([A-Za-z]+|.)/.exec(rest);
      if (cmd) {
        out += cmd[0];
        i += cmd[0].length;
        continue;
      }
      out += ch;
      i += 1;
      continue;
    }

    if (ch === '%' && !inRawEnv() && !inMathEnv() && mathMode === null) {
      out += '\\%';
      i += 1;
      continue;
    }

    if (ch === '$') {
      if (mathMode === null) {
        const isDouble = src[i + 1] === '$';
        mathMode = isDouble ? '$$' : '$';
        out += isDouble ? '$$' : '$';
        i += isDouble ? 2 : 1;
        continue;
      }
      if (mathMode === '$' && ch === '$') {
        mathMode = null;
        out += '$';
        i += 1;
        continue;
      }
      if (mathMode === '$$' && src[i + 1] === '$') {
        mathMode = null;
        out += '$$';
        i += 2;
        continue;
      }
      out += '$';
      i += 1;
      continue;
    }

    if (ch === '&' && escapeAmp()) {
      out += ESCAPE['&'];
      i += 1;
      continue;
    }
    if (ch !== '&' && ESCAPE[ch] && escapeOther()) {
      out += ESCAPE[ch];
      i += 1;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}
