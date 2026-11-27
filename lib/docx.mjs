import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseBlocks } from './docx-blocks.mjs';
import { inlineRuns, plain, run, xml } from './docx-inline.mjs';
import {
  COLUMN_WIDTH, TEXT_WIDTH, TITLE_SECTION, contentTypesXml, coreXml, documentRelsXml, documentXml,
  numberingXml, rootRelsXml, settingsXml, stylesXml, THEMES,
} from './docx-parts.mjs';
import { mathToOmml } from './latex-math.mjs';
import { resolveInside } from './paths.mjs';
import { getTemplate } from './templates.mjs';
import { sanitizeSectionBody } from './sanitize.mjs';
import { zip } from './zip.mjs';

const TEXT_EMU = 6629400;
const UNITS = { cm: 360000, mm: 36000, in: 914400, pt: 12700, bp: 12700 };
const ROMAN = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];

const roman = (value) => {
  let rest = value;
  return ROMAN.reduce((out, [size, symbol]) => {
    while (rest >= size) {
      out += symbol;
      rest -= size;
    }
    return out;
  }, '');
};
const upper = (value) => String.fromCharCode(64 + value);
const lower = (value) => String.fromCharCode(96 + value);

const paragraph = (style, content, extra = '') =>
  `<w:p><w:pPr><w:pStyle w:val="${style}"/>${extra}</w:pPr>${content}</w:p>`;
const tab = '<w:r><w:tab/></w:r>';

function numberBlocks(blocks, refs, theme) {
  const numeral = (value) => (theme.roman ? roman(value) : String(value));
  const count = { section: 0, sub: 0, subsub: 0, equation: 0, table: 0, figure: 0, runIn: 0 };
  let current = '';
  const link = (labels = [], text = current) => labels.forEach((label) => refs.set(label, text));

  const walk = (list) => {
    for (const block of list) {
      if (block.type === 'heading') {
        count.runIn = 0;
        if (block.level === 1) {
          if (block.unnumbered) {
            current = '';
          } else {
            count.section += 1;
            count.sub = 0;
            count.subsub = 0;
            current = numeral(count.section);
            block.number = theme.headDot ? `${current}.` : current;
          }
        } else if (block.level === 2) {
          count.sub += 1;
          count.subsub = 0;
          block.number = theme.roman ? `${upper(count.sub)}.` : `${count.section}.${count.sub}`;
          current = theme.roman ? `${roman(count.section)}-${upper(count.sub)}` : `${count.section}.${count.sub}`;
        } else {
          count.subsub += 1;
          block.number = theme.roman ? `${count.subsub})` : `${count.section}.${count.sub}.${count.subsub}`;
          current = theme.roman ? `${roman(count.section)}-${upper(count.sub)}${count.subsub}` : `${count.section}.${count.sub}.${count.subsub}`;
        }
        link(block.labels);
      } else if (block.type === 'label') {
        link(block.labels);
      } else if (block.type === 'para' && block.runIn !== null) {
        count.runIn += 1;
        block.letter = `${lower(count.runIn)})`;
      } else if (block.type === 'equation') {
        for (const row of block.rows) {
          if (row.numbered) {
            count.equation += 1;
            row.number = count.equation;
          }
          link(row.labels, row.numbered ? String(row.number) : current);
        }
      } else if (block.type === 'table') {
        count.table += 1;
        block.number = theme.tableStyle === 'roman' ? roman(count.table) : String(count.table);
        link(block.labels, block.number);
      } else if (block.type === 'figure') {
        count.figure += 1;
        block.number = count.figure;
        link(block.labels, String(block.number));
      } else if (block.type === 'list') {
        block.items.forEach((item) => walk(item.blocks));
      }
    }
  };
  walk(blocks);
}

function imageSize(buffer, extension) {
  if (extension === '.png') return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  if (extension === '.gif') return { width: buffer.readUInt16LE(6), height: buffer.readUInt16LE(8) };
  let i = 2;
  while (i + 9 < buffer.length) {
    if (buffer[i] !== 0xff) return null;
    const marker = buffer[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: buffer.readUInt16BE(i + 5), width: buffer.readUInt16BE(i + 7) };
    }
    i += 2 + buffer.readUInt16BE(i + 2);
  }
  return null;
}

function targetWidth(options, natural, columnEmu) {
  const width = /width\s*=\s*([\d.]+)\s*(\\[A-Za-z]+|[a-z]{2})?/.exec(options);
  const scale = /scale\s*=\s*([\d.]+)/.exec(options);
  let emu = natural;
  if (width) {
    const unit = width[2] ?? '';
    if (UNITS[unit]) emu = Number(width[1]) * UNITS[unit];
    else emu = Number(width[1]) * (unit === '\\textwidth' ? TEXT_EMU : columnEmu);
  } else if (scale) {
    emu = natural * Number(scale[1]);
  }
  return Math.min(Math.round(emu), columnEmu);
}

async function embedGraphic(graphic, ctx) {
  const candidates = [graphic.file, `${graphic.file}.png`, `${graphic.file}.jpg`, `${graphic.file}.jpeg`];
  for (const candidate of candidates) {
    let full;
    let buffer;
    try {
      full = resolveInside(ctx.dir, candidate);
      buffer = await readFile(full);
    } catch {
      continue;
    }
    const extension = path.extname(full).toLowerCase();
    const size = ['.png', '.jpg', '.jpeg', '.gif'].includes(extension) ? imageSize(buffer, extension) : null;
    if (!size) break;
    let image = ctx.images.find((item) => item.source === full);
    if (!image) {
      const name = `image${ctx.images.length + 1}.${extension === '.jpg' ? 'jpeg' : extension.slice(1)}`;
      image = { source: full, id: `rId${10 + ctx.images.length}`, name, data: buffer };
      ctx.images.push(image);
    }
    const cx = targetWidth(graphic.options, size.width * 12700, ctx.columnWidth * 635);
    const cy = Math.round((cx * size.height) / size.width);
    ctx.drawing += 1;
    return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${ctx.drawing}" name="Gambar ${ctx.drawing}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${ctx.drawing}" name="${xml(image.name)}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${image.id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
  }
  return run(`[Gambar tidak didukung di Word: ${graphic.file}]`, { i: true });
}

function renderTable(block, ctx) {
  const caption = !block.caption
    ? ''
    : ctx.theme.tableStyle === 'roman'
      ? paragraph('TableCaption', run(`TABLE ${block.number}`)) + paragraph('TableCaption', inlineRuns(block.caption, ctx), '<w:spacing w:before="0" w:after="60"/>')
      : paragraph('TableCaption', run(`Table ${block.number}. `, { b: true }) + inlineRuns(block.caption, ctx));
  if (!block.grid?.rows.length) return caption;
  const { rows, width } = block.grid;
  const weights = Array(width).fill(3);
  for (const row of rows) {
    for (const cell of row.cells) {
      if (cell.span === 1) weights[cell.start - 1] = Math.max(weights[cell.start - 1], cell.text.replace(/\\[A-Za-z]+|[{}_\\]/g, '').trim().length + 2);
    }
  }
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0);
  const tableWidth = Math.min(ctx.columnWidth, weightSum * 85);
  const widths = weights.map((weight) => Math.floor((tableWidth * weight) / weightSum));
  const spanWidth = (cell) => widths.slice(cell.start - 1, cell.start - 1 + cell.span).reduce((sum, value) => sum + value, 0);
  const line = (side) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="auto"/>`;
  const body = rows
    .map((row) => {
      const cells = row.cells
        .map((cell) => {
          const covered = Array.from({ length: cell.span }, (_, index) => cell.start + index);
          const top = row.top === 'all' || (row.top instanceof Set && covered.some((column) => row.top.has(column)));
          const borders = (top ? line('top') : '') + (cell.left ? line('left') : '') + (row.bottom ? line('bottom') : '') + (cell.right ? line('right') : '');
          const span = cell.span > 1 ? `<w:gridSpan w:val="${cell.span}"/>` : '';
          return `<w:tc><w:tcPr><w:tcW w:w="${spanWidth(cell)}" w:type="dxa"/>${span}${borders ? `<w:tcBorders>${borders}</w:tcBorders>` : ''}<w:vAlign w:val="center"/></w:tcPr>${paragraph('TableText', inlineRuns(cell.text, ctx), `<w:jc w:val="${cell.align}"/>`)}</w:tc>`;
        })
        .join('');
      return `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cells}</w:tr>`;
    })
    .join('');
  const grid = widths.map((value) => `<w:gridCol w:w="${value}"/>`).join('');
  const table = `<w:tbl><w:tblPr><w:tblW w:w="${tableWidth}" w:type="dxa"/><w:jc w:val="center"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="60" w:type="dxa"/><w:right w:w="60" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${body}</w:tbl>`;
  return caption + table + paragraph('Spacer', '');
}

async function renderList(block, ctx, level = 0) {
  if (block.ordered) ctx.ordered += 1;
  const numId = block.ordered ? ctx.ordered + 1 : 1;
  const numbering = `<w:numPr><w:ilvl w:val="${level}"/><w:numId w:val="${numId}"/></w:numPr>`;
  let out = '';
  for (const item of block.items) {
    let first = true;
    for (const child of item.blocks) {
      if (child.type === 'para') {
        const term = first && item.term ? run(`${item.term} `, { b: true }) : '';
        const extra = first ? numbering : `<w:ind w:left="${360 + level * 360}" w:firstLine="0"/>`;
        out += paragraph('ListParagraph', term + inlineRuns(child.text, ctx), extra);
        first = false;
      } else if (child.type === 'list') {
        out += await renderList(child, ctx, level + 1);
      } else {
        out += await renderBlock(child, ctx);
      }
    }
  }
  return out;
}

async function renderBlock(block, ctx) {
  switch (block.type) {
    case 'heading': {
      const number = block.number ? run(`${block.number} `) : '';
      const title = block.plainTitle ? run(plain(block.title)) : inlineRuns(block.title, ctx);
      return paragraph(`Heading${block.level}`, number + title);
    }
    case 'para': {
      if (block.runIn === null) return paragraph('Normal', inlineRuns(block.text, ctx));
      const lead = run(`${block.letter} `, { i: true }) + inlineRuns(block.runIn, ctx, { i: true }) + run(block.text ? ': ' : '', { i: true });
      return paragraph('Normal', lead + inlineRuns(block.text, ctx));
    }
    case 'list':
      return renderList(block, ctx);
    case 'equation':
      return block.rows
        .map((row) => {
          if (!row.numbered) return paragraph('Equation', `<m:oMathPara><m:oMath>${mathToOmml(row.math)}</m:oMath></m:oMathPara>`);
          return paragraph('Equation', `${tab}<m:oMath>${mathToOmml(row.math)}</m:oMath>${tab}${run(`(${row.number})`)}`);
        })
        .join('');
    case 'table':
      return renderTable(block, ctx);
    case 'figure': {
      let pictures = '';
      for (const graphic of block.graphics) pictures += await embedGraphic(graphic, ctx);
      const caption = block.caption
        ? paragraph('FigureCaption', run(`${ctx.theme.figure} ${block.number}. `) + inlineRuns(block.caption, ctx))
        : '';
      return paragraph('Figure', pictures) + caption;
    }
    case 'code':
      return block.text.split('\n').map((line) => paragraph('Code', run(line, { mono: true }))).join('');
    case 'note':
      return paragraph('Normal', run(block.text, { i: true }));
    default:
      return '';
  }
}

function authorTable(authors, align) {
  const perRow = Math.min(3, authors.length);
  const width = Math.floor(TEXT_WIDTH / perRow);
  const cell = (author) => {
    const italic = [author.dept, author.institution].filter(Boolean).map((line) => paragraph('AuthorAffiliation', run(plain(line), { i: true })));
    const normal = [author.city, author.email].filter(Boolean).map((line) => paragraph('AuthorAffiliation', run(plain(line))));
    const content = paragraph('AuthorName', run(plain(author.name))) + italic.join('') + normal.join('');
    return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/></w:tcPr>${content}</w:tc>`;
  };
  const rows = [];
  for (let i = 0; i < authors.length; i += perRow) rows.push(authors.slice(i, i + perRow));
  const grid = Array.from({ length: perRow }, () => `<w:gridCol w:w="${width}"/>`).join('');
  return `<w:tbl><w:tblPr><w:tblW w:w="${width * perRow}" w:type="dxa"/><w:jc w:val="${align}"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${rows
    .map((row) => `<w:tr>${row.map(cell).join('')}</w:tr>`)
    .join('')}</w:tbl>`;
}

function titleBlock(meta, keywordsLabel, theme) {
  const authors = (meta.authors ?? []).filter((author) => author.name || author.email);
  const spacer = `<w:p><w:pPr><w:pStyle w:val="Spacer"/><w:spacing w:after="0" w:line="360" w:lineRule="exact"/>${TITLE_SECTION}</w:pPr></w:p>`;
  const paragraphs = String(meta.abstract ?? '').split(/\n\s*\n/).map((text) => text.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
  const abstract = paragraphs.map((text, index) =>
    paragraph('Abstract', (index === 0 ? run(theme.absLabel, { b: true }) : '') + run(plain(text))),
  );
  const keywords = meta.keywords?.trim() ? paragraph('Abstract', run(`${keywordsLabel}${theme.keySep}`, { b: true }) + run(plain(meta.keywords.trim()))) : '';
  return (
    paragraph('Title', run(plain(meta.title))) +
    (authors.length ? authorTable(authors, theme.align) : '') +
    spacer +
    abstract.join('') +
    keywords
  );
}

async function readBibliography(dir) {
  let text = '';
  try {
    text = await readFile(path.join(dir, 'bib.tex'), 'utf8');
  } catch {
    return [];
  }
  const parts = text.split(/\\bibitem(?:\[[^\]]*\])?\{([^}]*)\}/);
  const entries = [];
  for (let i = 1; i < parts.length; i += 2) {
    entries.push({ key: parts[i], text: parts[i + 1].replace(/\\end\{thebibliography\}[\s\S]*$/, '').trim() });
  }
  return entries;
}

export async function buildDocx(meta, dir) {
  const { columns, keywordsLabel, theme: themeName } = getTemplate(meta.template).docx;
  const theme = THEMES[themeName];
  const columnWidth = columns === 2 ? COLUMN_WIDTH : TEXT_WIDTH;
  const ctx = { dir, columnWidth, theme, refs: new Map(), cites: new Map(), images: [], ordered: 0, drawing: 0 };
  const bibliography = await readBibliography(dir);
  bibliography.forEach((entry, index) => ctx.cites.set(entry.key, index + 1));

  const blocks = (meta.sections ?? []).flatMap((section) => [
    { type: 'heading', level: 1, title: section.title, plainTitle: true, unnumbered: section.unnumbered, labels: [] },
    ...parseBlocks(sanitizeSectionBody(section.body ?? '')),
  ]);
  numberBlocks(blocks, ctx.refs, theme);

  let body = titleBlock(meta, keywordsLabel, theme);
  for (const block of blocks) body += await renderBlock(block, ctx);
  if (bibliography.length) {
    body += paragraph('Heading1', run('References'));
    for (const [index, entry] of bibliography.entries()) {
      body += paragraph('Reference', run(theme.refLabel === 'bracket' ? `[${index + 1}]` : `${index + 1}.`) + tab + inlineRuns(entry.text, ctx));
    }
  }

  return zip([
    { name: '[Content_Types].xml', data: contentTypesXml },
    { name: '_rels/.rels', data: rootRelsXml },
    { name: 'docProps/core.xml', data: coreXml(xml(plain(meta.title))) },
    { name: 'word/document.xml', data: documentXml(body, columns) },
    { name: 'word/_rels/document.xml.rels', data: documentRelsXml(ctx.images) },
    { name: 'word/styles.xml', data: stylesXml(theme, columnWidth) },
    { name: 'word/numbering.xml', data: numberingXml(ctx.ordered) },
    { name: 'word/settings.xml', data: settingsXml },
    ...ctx.images.map((image) => ({ name: `word/media/${image.name}`, data: image.data })),
  ]);
}
