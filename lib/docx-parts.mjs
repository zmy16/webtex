const HEADER = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';

export const COLUMN_WIDTH = 5040;
export const PAGE_WIDTH = 12240;
export const PAGE_MARGIN_X = 900;
export const TEXT_WIDTH = PAGE_WIDTH - 2 * PAGE_MARGIN_X;

const PAGE =
  `<w:pgSz w:w="${PAGE_WIDTH}" w:h="15840"/><w:pgMar w:top="1080" w:right="${PAGE_MARGIN_X}" w:bottom="1440" w:left="${PAGE_MARGIN_X}" w:header="720" w:footer="720" w:gutter="0"/>`;

export const TITLE_SECTION = `<w:sectPr>${PAGE}<w:cols w:num="1"/></w:sectPr>`;
const bodySection = (columns) => `<w:sectPr><w:type w:val="continuous"/>${PAGE}<w:cols w:num="${columns}" w:space="360"/></w:sectPr>`;

export const documentXml = (body, columns) =>
  `${HEADER}<w:document ${W} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}${bodySection(columns)}</w:body></w:document>`;

export const contentTypesXml = `${HEADER}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="gif" ContentType="image/gif"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`;

export const rootRelsXml = `${HEADER}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`;

export const coreXml = (title) =>
  `${HEADER}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${title}</dc:title><dc:creator>WebTex</dc:creator></cp:coreProperties>`;

export const documentRelsXml = (images) =>
  `${HEADER}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>${images
    .map((image) => `<Relationship Id="${image.id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${image.name}"/>`)
    .join('')}</Relationships>`;

export const settingsXml = `${HEADER}<w:settings ${W}><w:defaultTabStop w:val="720"/><w:autoHyphenation/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`;

const level = (index, format, text, left, hanging, font = '') =>
  `<w:lvl w:ilvl="${index}"><w:start w:val="1"/><w:numFmt w:val="${format}"/><w:lvlText w:val="${text}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${left}" w:hanging="${hanging}"/></w:pPr>${font}</w:lvl>`;

export const numberingXml = (orderedCount) => {
  const bullets = `<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>${level(0, 'bullet', '•', 360, 216)}${level(1, 'bullet', '•', 720, 216)}</w:abstractNum>`;
  const decimals = `<w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="hybridMultilevel"/>${level(0, 'decimal', '%1)', 360, 288)}${level(1, 'lowerLetter', '(%2)', 720, 288)}</w:abstractNum>`;
  const bulletNum = '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>';
  const orderedNums = Array.from(
    { length: orderedCount },
    (_, index) =>
      `<w:num w:numId="${index + 2}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`,
  ).join('');
  return `${HEADER}<w:numbering ${W}>${bullets}${decimals}${bulletNum}${orderedNums}</w:numbering>`;
};

const style = (id, name, { based = 'Normal', next, ppr = '', rpr = '', isDefault = false } = {}) =>
  `<w:style w:type="paragraph"${isDefault ? ' w:default="1"' : ''} w:styleId="${id}"><w:name w:val="${name}"/>${isDefault ? '' : `<w:basedOn w:val="${based}"/>`}${next ? `<w:next w:val="${next}"/>` : ''}<w:qFormat/>${ppr ? `<w:pPr>${ppr}</w:pPr>` : ''}${rpr ? `<w:rPr>${rpr}</w:rPr>` : ''}</w:style>`;

const NO_INDENT = '<w:ind w:firstLine="0"/>';
const NO_HYPHEN = '<w:suppressAutoHyphens/>';
const size = (half) => `<w:sz w:val="${half}"/><w:szCs w:val="${half}"/>`;

const IEEE_THEME = {
  font: 'Times New Roman',
  body: 20,
  indent: 288,
  after: 0,
  title: 48,
  titleBold: false,
  titleFont: '',
  align: 'center',
  roman: true,
  headDot: true,
  headSize: 20,
  headBold: false,
  headCaps: 'small',
  headAlign: 'center',
  headFont: '',
  sub: 'italic',
  abstractSize: 18,
  abstractStyle: 'bold-italic',
  absLabel: 'Abstract\u2014',
  keySep: '\u2014',
  refSize: 16,
  refLabel: 'bracket',
  figure: 'Fig.',
  tableStyle: 'roman',
  small: 16,
};

export const THEMES = {
  ieee: IEEE_THEME,
  elsevier: { ...IEEE_THEME, body: 24, indent: 0, after: 120, title: 36, roman: false, headDot: false, headSize: 24, headBold: true, headCaps: 'none', headAlign: 'left', sub: 'bold', abstractSize: 22, abstractStyle: 'plain', absLabel: 'Abstract. ', keySep: ': ', refSize: 20, tableStyle: 'plain', small: 20 },
  springer: { ...IEEE_THEME, indent: 340, title: 28, titleBold: true, roman: false, headDot: false, headSize: 24, headBold: true, headCaps: 'none', headAlign: 'left', sub: 'bold', abstractStyle: 'plain', absLabel: 'Abstract. ', keySep: ': ', refSize: 18, refLabel: 'dot', tableStyle: 'plain', small: 18 },
  acm: { ...IEEE_THEME, font: 'Cambria', body: 18, indent: 0, after: 100, title: 28, titleBold: true, titleFont: 'Arial', roman: false, headDot: false, headSize: 18, headBold: true, headCaps: 'upper', headAlign: 'left', headFont: 'Arial', sub: 'bold', abstractSize: 17, abstractStyle: 'plain', absLabel: 'Abstract. ', keySep: ': ', figure: 'Figure', tableStyle: 'plain', small: 16 },
  mdpi: { ...IEEE_THEME, font: 'Palatino Linotype', indent: 240, title: 36, titleBold: true, align: 'left', roman: false, headSize: 20, headBold: true, headCaps: 'none', headAlign: 'left', sub: 'bold', abstractSize: 20, abstractStyle: 'plain', absLabel: 'Abstract: ', keySep: ': ', refSize: 18, refLabel: 'dot', figure: 'Figure', tableStyle: 'plain', small: 18 },
  tandf: { ...IEEE_THEME, body: 22, indent: 240, title: 32, titleBold: true, align: 'left', roman: false, headSize: 24, headBold: true, headCaps: 'none', headAlign: 'left', sub: 'bold', abstractSize: 20, abstractStyle: 'plain', absLabel: 'Abstract. ', keySep: ': ', refSize: 20, figure: 'Figure', tableStyle: 'plain', small: 20 },
};

const fontTag = (font) => (font ? `<w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}"/>` : '');
const BOLD = '<w:b/><w:bCs/>';

export const stylesXml = (theme, columnWidth) => {
  const caps = { small: '<w:smallCaps/>', upper: '<w:caps/>', none: '' }[theme.headCaps];
  const subFormat = theme.sub === 'bold' ? BOLD : '<w:i/><w:iCs/>';
  const plainTables = theme.tableStyle === 'plain';
  return `${HEADER}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${theme.font}" w:hAnsi="${theme.font}" w:eastAsia="${theme.font}" w:cs="${theme.font}"/>${size(theme.body)}<w:lang w:val="en-US" w:eastAsia="en-US" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>${[
    style('Normal', 'Normal', { isDefault: true, ppr: `<w:spacing w:after="${theme.after}"/><w:ind w:firstLine="${theme.indent}"/><w:jc w:val="both"/>` }),
    style('Title', 'Title', { next: 'Normal', ppr: `${NO_HYPHEN}<w:spacing w:before="0" w:after="160"/>${NO_INDENT}<w:jc w:val="${theme.align}"/>`, rpr: `${fontTag(theme.titleFont)}${theme.titleBold ? BOLD : ''}${size(theme.title)}` }),
    style('AuthorName', 'Author Name', { ppr: `<w:keepNext/>${NO_HYPHEN}<w:spacing w:before="60"/>${NO_INDENT}<w:jc w:val="${theme.align}"/>`, rpr: size(theme.body + 2) }),
    style('AuthorAffiliation', 'Author Affiliation', { ppr: `${NO_HYPHEN}${NO_INDENT}<w:jc w:val="${theme.align}"/>`, rpr: size(theme.body) }),
    style('Abstract', 'Abstract', { ppr: `${NO_INDENT}<w:jc w:val="both"/>`, rpr: `${theme.abstractStyle === 'bold-italic' ? `${BOLD}<w:i/><w:iCs/>` : ''}${size(theme.abstractSize)}` }),
    style('Heading1', 'heading 1', { next: 'Normal', ppr: `<w:keepNext/>${NO_HYPHEN}<w:spacing w:before="240" w:after="80"/>${NO_INDENT}<w:jc w:val="${theme.headAlign}"/><w:outlineLvl w:val="0"/>`, rpr: `${fontTag(theme.headFont)}${theme.headBold ? BOLD : ''}${caps}${size(theme.headSize)}` }),
    style('Heading2', 'heading 2', { next: 'Normal', ppr: `<w:keepNext/>${NO_HYPHEN}<w:spacing w:before="120" w:after="60"/>${NO_INDENT}<w:jc w:val="left"/><w:outlineLvl w:val="1"/>`, rpr: `${fontTag(theme.headFont)}${subFormat}${size(theme.body)}` }),
    style('Heading3', 'heading 3', { next: 'Normal', ppr: `<w:keepNext/>${NO_HYPHEN}<w:spacing w:before="60" w:after="40"/><w:ind w:firstLine="${theme.indent}"/><w:jc w:val="left"/><w:outlineLvl w:val="2"/>`, rpr: `${fontTag(theme.headFont)}${subFormat}${size(theme.body)}` }),
    style('Equation', 'Equation', { ppr: `<w:tabs><w:tab w:val="center" w:pos="${columnWidth / 2}"/><w:tab w:val="right" w:pos="${columnWidth}"/></w:tabs><w:spacing w:before="60" w:after="60"/>${NO_INDENT}<w:jc w:val="left"/>` }),
    style('ListParagraph', 'List Paragraph', { ppr: `${NO_INDENT}<w:jc w:val="both"/>` }),
    style('Figure', 'Figure', { ppr: `<w:keepNext/><w:spacing w:before="120" w:after="60"/>${NO_INDENT}<w:jc w:val="center"/>` }),
    style('FigureCaption', 'Figure Caption', { ppr: `<w:spacing w:after="160"/>${NO_INDENT}<w:jc w:val="center"/>`, rpr: size(theme.small) }),
    style('TableCaption', 'Table Caption', { ppr: `<w:keepNext/>${NO_HYPHEN}<w:spacing w:before="120"${plainTables ? ' w:after="60"' : ''}/>${NO_INDENT}<w:jc w:val="${plainTables ? 'left' : 'center'}"/>`, rpr: `${plainTables ? '' : '<w:smallCaps/>'}${size(theme.small)}` }),
    style('TableText', 'Table Text', { ppr: `${NO_INDENT}<w:jc w:val="center"/>`, rpr: size(theme.small) }),
    style('Reference', 'Reference', { ppr: `<w:tabs><w:tab w:val="left" w:pos="360"/></w:tabs><w:ind w:left="360" w:hanging="360"/><w:jc w:val="both"/>`, rpr: size(theme.refSize) }),
    style('Code', 'Code', { ppr: `${NO_INDENT}<w:jc w:val="left"/>`, rpr: `<w:rFonts w:ascii="Courier New" w:hAnsi="Courier New" w:cs="Courier New"/>${size(18)}` }),
    style('Spacer', 'Spacer', { ppr: `<w:spacing w:after="0" w:line="120" w:lineRule="exact"/>${NO_INDENT}`, rpr: size(8) }),
  ].join('')}</w:styles>`;
};
