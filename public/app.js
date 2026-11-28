const $ = (id) => document.getElementById(id);
const els = {
  projectSelect: $('project-select'),
  projectMenu: $('project-menu'),
  deleteProject: $('delete-project'),
  newProject: $('new-project'),
  compile: $('compile'),
  download: $('download'),
  downloadMenu: $('download-menu'),
  preview: $('preview'),
  log: $('log'),
  loading: $('preview-loading'),
  loadingText: $('preview-loading-text'),
  progress: $('compile-progress'),
  banner: $('system-banner'),
  welcome: $('welcome'),
  welcomeCreate: $('welcome-create'),
  previewScroll: $('preview-scroll'),
  previewSizer: $('preview-sizer'),
  zoomIn: $('zoom-in'),
  zoomOut: $('zoom-out'),
  zoomLabel: $('zoom-label'),
  errorStrip: $('preview-error'),
  previewEmpty: $('preview-empty'),
  logToggle: $('log-toggle'),
  splitter: $('splitter'),
  editorPane: $('editor-pane'),
  previewPane: $('preview-pane'),
  previewFull: $('preview-full'),
  workspace: document.querySelector('.workspace'),
  formPane: $('form-pane'),
  metaForm: $('meta-form'),
  formNote: $('form-note'),
  authorsHost: $('authors'),
  sectionsHost: $('sections'),
  addAuthor: $('add-author'),
  referencesHost: $('references'),
  addReference: $('add-reference'),
  addSection: $('add-section'),
  deleteSection: $('delete-section'),
  outline: $('outline'),
  formStage: $('form-stage'),
  stageGroups: [...document.querySelectorAll('#form-stage [data-stage]')],
  presets: [...document.querySelectorAll('#view-presets .preset')],
};

const CHEVRON = '<svg class="chevron-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 9l6 6 6-6"/></svg>';

const state = {
  sidebar: localStorage.getItem('webtex.sidebar') === null ? innerWidth >= 1400 : localStorage.getItem('webtex.sidebar') !== 'off',
  project: localStorage.getItem('webtex.project') ?? '',
  fields: [],
  authorFields: [],
  hasMeta: false,
  lastSavedSnapshot: null,
  compiledSnapshot: null,
};

const api = async (url, options) => {
  const res = await fetch(url, options);
  const body = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
  if (!res.ok || body.ok === false) throw new Error(body.error ?? `HTTP ${res.status}`);
  return body;
};

let statusLockUntil = 0;
const statusLocked = () => Date.now() < statusLockUntil;

let statusToast = null;
let statusHideTimer = null;

const setStatus = (text, kind = '') => {
  if (!text) {
    statusToast?.classList.remove('show');
    return;
  }
  if (!statusToast) {
    statusToast = document.createElement('div');
    statusToast.className = 'toast';
    statusToast.setAttribute('role', 'status');
    statusToast.setAttribute('aria-live', 'polite');
    document.body.appendChild(statusToast);
  }
  statusToast.textContent = text;
  statusToast.className = `toast ${kind} show`;
  clearTimeout(statusHideTimer);
  const delay = kind === 'bad' ? 6000 : 1800;
  statusHideTimer = setTimeout(() => {
    statusToast?.classList.remove('show');
  }, delay);
};

const setStatusSticky = (text, kind = '', ms = 4000) => {
  statusLockUntil = Date.now() + ms;
  setStatus(text, kind);
};

function setFormEnabled(enabled) {
  for (const control of els.metaForm.elements) control.disabled = !enabled;
  els.addAuthor.disabled = !enabled;
  els.addReference.disabled = !enabled;
  if (els.addSection) els.addSection.disabled = !enabled;
  for (const control of els.formPane.querySelectorAll('.card input, .card textarea, .card button')) {
    control.disabled = !enabled;
  }
}

function buildForm(fields, meta) {
  els.metaForm.innerHTML = '';
  for (const field of fields) {
    const wrap = document.createElement('div');
    wrap.className = 'field';

    const label = document.createElement('label');
    label.htmlFor = `f-${field.key}`;
    label.textContent = field.label;

    const control = document.createElement(field.type === 'textarea' ? 'textarea' : 'input');
    if (field.type !== 'textarea') control.type = 'text';
    control.id = `f-${field.key}`;
    control.value = meta?.[field.key] ?? '';
    control.addEventListener('input', scheduleMetaSave);

    const hint = document.createElement('span');
    hint.className = 'hint';
    hint.textContent = field.hint ?? '';

    wrap.append(label, control, hint);
    els.metaForm.appendChild(wrap);
  }
}

function formValues() {
  const values = {};
  for (const field of state.fields) {
    const control = $(`f-${field.key}`);
    if (control) values[field.key] = control.value;
  }
  values.authors = readAuthors();
  values.references = readReferences();
  values.sections = readSections();
  values.template = state.metaTemplate ?? null;
  return values;
}

function currentSnapshot() {
  const values = formValues();
  return JSON.stringify(values);
}

function readAuthors() {
  return [...els.authorsHost.querySelectorAll('.card')].map((card) => {
    const author = {};
    for (const field of state.authorFields) {
      author[field.key] = card.querySelector(`[data-key="${field.key}"]`)?.value ?? '';
    }
    return author;
  });
}

function makeAuthorCard(author, index) {
  const card = document.createElement('div');
  card.className = 'card';
  card.dataset.kind = 'author';

  const head = document.createElement('div');
  head.className = 'card-head';
  const title = document.createElement('span');
  title.className = 'card-title';
  title.textContent = `Penulis ${index + 1}`;
  const actions = document.createElement('div');
  actions.className = 'card-actions';

  const collapse = document.createElement('button');
  collapse.type = 'button';
  collapse.className = 'tiny ghost';
  collapse.innerHTML = CHEVRON;
  syncCollapse();
  collapse.addEventListener('click', () => {
    card.classList.toggle('collapsed');
    syncCollapse();
  });
  function syncCollapse() {
    const collapsed = card.classList.contains('collapsed');
    collapse.title = collapsed ? 'Buka bagian ini' : 'Minimize bagian ini';
    collapse.setAttribute('aria-expanded', String(!collapsed));
    collapse.setAttribute('aria-label', collapsed ? 'Buka' : 'Minimize');
  }

  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'tiny ghost';
  remove.textContent = 'Hapus';
  remove.title = 'Hapus penulis ini';
  remove.addEventListener('click', async () => {
    if (els.authorsHost.querySelectorAll('.card').length <= 1) {
      setStatus('minimal satu penulis', 'bad');
      return;
    }
    const name = card.querySelector('[data-key="name"]')?.value || `Penulis ${[...els.authorsHost.querySelectorAll('.card')].indexOf(card) + 1}`;
    const confirmed = await showDialog(`Hapus "${name}"?`, {
      confirmLabel: 'Hapus',
      confirmClass: 'danger',
      render(body) {
        const warn = document.createElement('p');
        warn.className = 'hint';
        warn.textContent = 'Penulis ini akan dihapus dari artikel. Perubahan tidak bisa dikembalikan.';
        body.appendChild(warn);
      },
      read() { return { confirmed: true }; },
    });
    if (!confirmed) return;
    card.remove();
    renumberAuthors();
    scheduleMetaSave();
  });

  actions.append(collapse, remove);
  head.append(title, actions);
  card.appendChild(head);

  for (const field of state.authorFields) {
    const wrap = document.createElement('div');
    wrap.className = 'field';
    const label = document.createElement('label');
    label.textContent = field.label;
    const control = document.createElement('input');
    control.type = 'text';
    control.dataset.key = field.key;
    control.value = author?.[field.key] ?? '';
    control.addEventListener('input', scheduleMetaSave);
    const hint = document.createElement('span');
    hint.className = 'hint';
    hint.textContent = field.hint ?? '';
    wrap.append(label, control, hint);
    card.appendChild(wrap);
  }

  return card;
}

function readReferences() {
  return [...els.referencesHost.querySelectorAll('.card')].map((card) => ({
    key: card.dataset.key,
    text: card.querySelector('textarea').value,
  }));
}

function nextReferenceKey() {
  const used = new Set([...els.referencesHost.querySelectorAll('.card')].map((card) => card.dataset.key));
  let number = used.size + 1;
  while (used.has(`ref${number}`)) number += 1;
  return `ref${number}`;
}

function syncReferences() {
  const cards = [...els.referencesHost.querySelectorAll('.card')];
  cards.forEach((card, index) => {
    card.querySelector('.card-title').textContent = `[${index + 1}]`;
  });
  let empty = els.referencesHost.querySelector('.empty');
  if (!cards.length && !empty) {
    empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'Belum ada referensi. Klik "+ Tambah referensi".';
    els.referencesHost.appendChild(empty);
  }
  if (cards.length) empty?.remove();
}

function makeReferenceCard(reference) {
  const card = document.createElement('div');
  card.className = 'card';
  card.dataset.key = reference?.key || nextReferenceKey();

  const head = document.createElement('div');
  head.className = 'card-head';
  const title = document.createElement('span');
  title.className = 'card-title';
  const actions = document.createElement('div');
  actions.className = 'card-actions';

  const mkMove = (svg, tip, direction) => {
    const move = document.createElement('button');
    move.type = 'button';
    move.className = 'tiny ghost';
    move.innerHTML = svg;
    move.title = tip;
    move.setAttribute('aria-label', tip);
    move.addEventListener('click', () => {
      if (direction < 0 && card.previousElementSibling?.classList.contains('card')) card.parentNode.insertBefore(card, card.previousElementSibling);
      if (direction > 0 && card.nextElementSibling) card.parentNode.insertBefore(card.nextElementSibling, card);
      syncReferences();
      scheduleMetaSave();
    });
    return move;
  };

  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'tiny ghost';
  remove.textContent = 'Hapus';
  remove.title = 'Hapus referensi ini';
  remove.addEventListener('click', async () => {
    const confirmed = await showDialog(`Hapus referensi ${card.querySelector('.card-title').textContent}?`, {
      confirmLabel: 'Hapus',
      confirmClass: 'danger',
      render(body) {
        const warn = document.createElement('p');
        warn.className = 'hint';
        warn.textContent = 'Referensi ini akan dihapus. Sitasi yang memakainya akan tampil sebagai [?].';
        body.appendChild(warn);
      },
      read() { return { confirmed: true }; },
    });
    if (!confirmed) return;
    card.remove();
    syncReferences();
    scheduleMetaSave();
  });

  actions.append(mkMove('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>', 'Naikkan urutan', -1), mkMove('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>', 'Turunkan urutan', 1), remove);
  head.append(title, actions);

  const field = document.createElement('div');
  field.className = 'field';
  const control = document.createElement('textarea');
  control.dataset.key = 'reference';
  control.value = reference?.text ?? '';
  control.placeholder = 'Contoh: A. Nama, "Judul artikel," Nama Jurnal, vol. 1, no. 2, pp. 10-20, 2024.';
  control.addEventListener('input', scheduleMetaSave);
  const hint = document.createElement('span');
  hint.className = 'hint';
  hint.textContent = 'Tulis lengkap, seperti yang akan tampil di daftar pustaka.';
  field.append(control, hint);

  card.append(head, field);
  return card;
}

function renderReferences(references) {
  els.referencesHost.innerHTML = '';
  for (const reference of references ?? []) els.referencesHost.appendChild(makeReferenceCard(reference));
  syncReferences();
}

async function openCiteDialog(textarea) {
  const references = readReferences().filter((reference) => reference.text.trim());
  if (!references.length) {
    setStatus('Belum ada referensi. Tambah dulu di bagian Referensi.', 'bad');
    return;
  }
  const picker = customSelect(
    references.map((reference, index) => ({ value: reference.key, label: `[${index + 1}] ${reference.text.slice(0, 70)}` })),
  );
  const values = await showDialog('Sisipkan sitasi', {
    render(body) {
      body.appendChild(fieldRow('Pilih referensi', picker));
    },
    read() {
      return { key: picker.value };
    },
  });
  if (values) insertAtCursor(textarea, tex(`@cite{${values.key}}`));
}

function renumberAuthors() {
  [...els.authorsHost.querySelectorAll('.card')].forEach((card, index) => {
    card.querySelector('.card-title').textContent = `Penulis ${index + 1}`;
  });
}

function renderAuthors(authors) {
  els.authorsHost.innerHTML = '';
  const list = authors?.length ? authors : [{}];
  list.forEach((author, index) => els.authorsHost.appendChild(makeAuthorCard(author, index)));
}

const SYMBOL_GROUPS = [
  {
    label: 'Yunani',
    items: [
      ['α', '\\alpha'], ['β', '\\beta'], ['γ', '\\gamma'], ['δ', '\\delta'],
      ['ε', '\\varepsilon'], ['θ', '\\theta'], ['λ', '\\lambda'], ['μ', '\\mu'],
      ['π', '\\pi'], ['ρ', '\\rho'], ['σ', '\\sigma'], ['τ', '\\tau'],
      ['φ', '\\phi'], ['χ', '\\chi'], ['ψ', '\\psi'], ['ω', '\\omega'],
      ['Δ', '\\Delta'], ['Σ', '\\Sigma'], ['Ω', '\\Omega'],
    ],
  },
  {
    label: 'Matematika',
    items: [
      ['±', '\\pm'], ['×', '\\times'], ['÷', '\\div'], ['≤', '\\leq'], ['≥', '\\geq'],
      ['≠', '\\neq'], ['≈', '\\approx'], ['∞', '\\infty'], ['∑', '\\sum'], ['∏', '\\prod'],
      ['∫', '\\int'], ['√', '\\sqrt{}'], ['∂', '\\partial'], ['∇', '\\nabla'],
      ['∈', '\\in'], ['∉', '\\notin'], ['⊂', '\\subset'], ['∪', '\\cup'], ['∩', '\\cap'],
      ['∀', '\\forall'], ['∃', '\\exists'], ['→', '\\rightarrow'], ['⇒', '\\Rightarrow'],
      ['↔', '\\leftrightarrow'], ['°', '^{\\circ}'], ['·', '\\cdot'],
    ],
  },
  {
    label: 'Format',
    layout: 'list',
    items: [
      ['Tebal', '\\textbf{}'], ['Miring', '\\textit{}'], ['Garis bawah', '\\underline{}'],
      ['Monospace', '\\texttt{}'], ['Kutipan', '\\begin{quote}\n\n\\end{quote}'],
      ['Daftar', '\\begin{itemize}\n  \\item \n  \\item \n\\end{itemize}'],
      ['Daftar nomor', '\\begin{enumerate}\n  \\item \n  \\item \n\\end{enumerate}'],
      ['Rumus sebaris', '$  $'],
      ['Rumus bernomor', '\\begin{equation}\n  \n  \\label{eq:1}\n\\end{equation}'],
      ['Sitasi', '\\cite{}'],
      ['Catatan kaki', '\\footnote{}'],
    ],
  },
];

function insertAtCursor(textarea, snippet) {
  const start = textarea.selectionStart ?? textarea.value.length;
  const end = textarea.selectionEnd ?? start;
  const before = textarea.value.slice(0, start);
  const after = textarea.value.slice(end);
  textarea.value = `${before}${snippet}${after}`;
  const brace = snippet.indexOf('{}');
  const caret = brace >= 0 ? start + brace + 1 : start + snippet.length;
  textarea.focus();
  textarea.setSelectionRange(caret, caret);
  textarea.dispatchEvent(new Event('input', { bubbles: true }));
}

const TOOLBAR_ICONS = {
  subbab: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12h8M4 18h16M4 6h16"/></svg>',
  table: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/></svg>',
  image: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>',
  math: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 18h16M14 6L10 18"/></svg>',
  cite: '<svg width="16" height="16" viewBox="0 0 26 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.75-2-2-2H4c-1.25 0-2 .75-2 2v6c0 1.25.75 2 2 2 0 4-1 6-1 8zm14 0c3 0 7-1 7-8V5c0-1.25-.75-2-2-2h-4c-1.25 0-2 .75-2 2v6c0 1.25.75 2 2 2 0 4-1 6-1 8z"/></svg>',
  symbol: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>'
};

function makeInsertToolbar(textarea, container) {
  const bar = document.createElement('div');
  bar.className = 'toolbar';

  const button = (iconSvg, label, title, onClick) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tool';
    b.innerHTML = `${iconSvg}<span>${label}</span>`;
    b.title = title;
    b.addEventListener('click', onClick);
    return b;
  };

  bar.appendChild(button(TOOLBAR_ICONS.subbab, 'Subbab', 'Sisipkan subbab', () => insertAtCursor(textarea, tex('@subsection{Judul Subbab}\n'))));
  bar.appendChild(button(TOOLBAR_ICONS.image, 'Gambar', 'Sisipkan gambar', () => openImageDialog(textarea)));
  bar.appendChild(button(TOOLBAR_ICONS.table, 'Tabel', 'Sisipkan tabel', () => openTableDialog(textarea)));
  bar.appendChild(button(TOOLBAR_ICONS.math, 'Rumus', 'Sisipkan rumus', () => insertAtCursor(textarea, tex('@begin{equation}\n  \n  @label{eq:1}\n@end{equation}\n'))));
  bar.appendChild(button(TOOLBAR_ICONS.cite, 'Sitasi', 'Sisipkan sitasi', () => openCiteDialog(textarea)));
  const symbolWrap = document.createElement('div');
  symbolWrap.className = 'symbol-wrap';
  const symbolToggle = button(TOOLBAR_ICONS.symbol, 'Simbol ▾', 'Sisipkan simbol & format', () => {
    const willOpen = panel.hidden;
    panel.hidden = !willOpen;
    if (willOpen) placePanel();
  });
  const panel = document.createElement('div');
  panel.className = 'symbol-panel';
  panel.hidden = true;

  const placePanel = () => {
    panel.classList.remove('above');
    panel.style.maxHeight = '';
    const rect = symbolToggle.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    if (spaceBelow >= 300 || spaceBelow >= spaceAbove) {
      panel.style.maxHeight = `${Math.max(180, Math.min(360, spaceBelow))}px`;
    } else {
      panel.classList.add('above');
      panel.style.maxHeight = `${Math.max(180, Math.min(360, spaceAbove))}px`;
    }
  };
  window.addEventListener('resize', () => {
    if (!panel.hidden) placePanel();
  });

  for (const group of SYMBOL_GROUPS) {
    const title = document.createElement('div');
    title.className = 'symbol-group-title';
    title.textContent = group.label;
    panel.appendChild(title);

    const isList = group.layout === 'list';
    const grid = document.createElement('div');
    grid.className = isList ? 'symbol-list' : 'symbol-grid';
    for (const [display, latex] of group.items) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = isList ? 'symbol symbol-text' : 'symbol';
      b.textContent = display;
      b.title = latex.replace(/\\n/g, ' ⏎ ');
      b.addEventListener('click', () => {
        insertAtCursor(textarea, latex);
        panel.hidden = true;
      });
      grid.appendChild(b);
    }
    panel.appendChild(grid);
  }

  symbolWrap.append(symbolToggle, panel);
  bar.appendChild(symbolWrap);
  return bar;
}

function showDialog(title, bodyBuilder) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'dialog-overlay';
    const box = document.createElement('div');
    box.className = 'dialog';
    const head = document.createElement('div');
    head.className = 'dialog-head';
    head.textContent = title;
    const body = document.createElement('div');
    body.className = 'dialog-body';
    const foot = document.createElement('div');
    foot.className = 'dialog-foot';

    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'ghost';
    cancel.textContent = bodyBuilder.cancelLabel ?? 'Batal';
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = bodyBuilder.confirmClass ?? 'primary';
    ok.textContent = bodyBuilder.confirmLabel ?? 'Sisipkan';

    const close = (value) => {
      overlay.remove();
      document.removeEventListener('keydown', onKey);
      resolve(value);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') close(null);
      else if (event.key === 'Enter' && !['BUTTON', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)) ok.click();
    };
    document.addEventListener('keydown', onKey);

    cancel.addEventListener('click', () => close(null));
    ok.addEventListener('click', () => close(bodyBuilder.read()));
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) close(null);
    });

    bodyBuilder.render(body);
    foot.append(cancel, ok);
    box.append(head, body, foot);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
    bodyBuilder.renderFocus?.();
    if (bodyBuilder.confirmClass === 'danger') cancel.focus();
  });
}

function customSelect(items, initial) {
  const wrap = document.createElement('div');
  wrap.className = 'select-wrap';
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'select-trigger';
  const label = document.createElement('span');
  const chevron = document.createElement('span');
  chevron.className = 'select-chevron';
  chevron.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
  trigger.append(label, chevron);
  const menu = document.createElement('ul');
  menu.className = 'dropdown-menu select-menu';
  menu.hidden = true;
  let current = initial ?? items[0].value;

  const paint = () => {
    label.textContent = items.find((item) => item.value === current)?.label ?? '';
    for (const option of menu.children) option.firstChild.classList.toggle('selected', option.dataset.value === current);
  };
  const setOpen = (open) => {
    menu.hidden = !open;
    wrap.classList.toggle('open', open);
    if (open) document.addEventListener('click', onOutside);
    else document.removeEventListener('click', onOutside);
  };
  const onOutside = (event) => {
    if (!wrap.contains(event.target)) setOpen(false);
  };

  for (const item of items) {
    const entry = document.createElement('li');
    entry.dataset.value = item.value;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'project-option';
    button.textContent = item.label;
    entry.appendChild(button);
    menu.appendChild(entry);
  }
  trigger.addEventListener('click', () => setOpen(menu.hidden));
  trigger.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) {
      event.stopPropagation();
      setOpen(false);
    }
  });
  menu.addEventListener('click', (event) => {
    const entry = event.target.closest('li');
    if (!entry) return;
    const changed = entry.dataset.value !== current;
    current = entry.dataset.value;
    paint();
    setOpen(false);
    trigger.focus();
    if (changed) wrap.dispatchEvent(new Event('change'));
  });

  Object.defineProperty(wrap, 'value', {
    get: () => current,
    set: (value) => {
      current = value;
      paint();
    },
  });
  wrap.append(trigger, menu);
  paint();
  return wrap;
}

function fieldRow(labelText, input) {
  const wrap = document.createElement('div');
  wrap.className = 'field';
  const label = document.createElement('label');
  label.textContent = labelText;
  wrap.append(label, input);
  return wrap;
}

async function openTableDialog(textarea) {
  const cols = Object.assign(document.createElement('input'), { type: 'number', min: '1', max: '12', value: '3' });
  const rows = Object.assign(document.createElement('input'), { type: 'number', min: '1', max: '40', value: '3' });
  const caption = Object.assign(document.createElement('input'), { type: 'text', value: 'Tabel Hasil Pengujian' });
  const header = Object.assign(document.createElement('input'), { type: 'checkbox' });
  header.checked = true;

  const result = await showDialog('Sisipkan tabel', {
    render(body) {
      body.append(
        fieldRow('Jumlah kolom', cols),
        fieldRow('Jumlah baris', rows),
        fieldRow('Keterangan tabel', caption),
        fieldRow('Baris pertama jadi judul kolom', header),
      );
    },
    renderFocus() {
      cols.focus();
      cols.select();
    },
    read() {
      return {
        cols: Math.max(1, Math.min(12, Number(cols.value) || 1)),
        rows: Math.max(1, Math.min(40, Number(rows.value) || 1)),
        caption: caption.value.trim(),
        header: header.checked,
      };
    },
  });
  if (!result) return;

  const columnSpec = 'l'.padEnd(result.cols, 'c').slice(0, result.cols);
  const cell = (row, col) => (result.header && row === 0 ? tex(`@textbf{Kolom ${col + 1}}`) : '  ');
  const lines = [
    '\\begin{table}[!t]',
    '  \\centering',
  ];
  if (result.caption) lines.push(`  \\caption{${result.caption}}`);
  lines.push('  \\label{tab:hasil}', '  \\begin{tabular}{' + columnSpec + '}', '    \\hline');
  for (let row = 0; row < result.rows; row += 1) {
    lines.push('    ' + Array.from({ length: result.cols }, (_, col) => cell(row, col)).join(' & ') + ' \\\\');
    if (row === 0 && result.header) lines.push('    \\hline');
  }
  lines.push('    \\hline', '  \\end{tabular}', '\\end{table}', '');
  insertAtCursor(textarea, lines.join('\n'));
}

const BS = String.fromCharCode(92);
const tex = (body) => body.replace(/@/g, BS);

const IMAGE_SIZES = [
  { id: 'column', label: 'Lebar kolom (standar)', latex: tex('@columnwidth'), percent: 100 },
  { id: 'half', label: 'Setengah kolom', latex: tex('0.5@columnwidth'), percent: 50 },
  { id: 'third', label: 'Sepertiga kolom', latex: tex('0.33@columnwidth'), percent: 33 },
  { id: 'full', label: 'Selebar halaman', latex: tex('@textwidth'), percent: 100 },
  { id: 'small', label: 'Kecil (5 cm)', latex: '5cm', percent: 40 },
  { id: 'medium', label: 'Sedang (8 cm)', latex: '8cm', percent: 65 },
  { id: 'large', label: 'Besar (12 cm)', latex: '12cm', percent: 90 },
];

function percentToWidth(percent) {
  if (percent >= 100) return tex('@columnwidth');
  return `${(percent / 100).toFixed(2)}${BS}columnwidth`;
}

async function openImageDialog(textarea) {
  let uploaded = null;
  const fileInput = Object.assign(document.createElement('input'), { type: 'file', accept: '.png,.jpg,.jpeg,.gif,.webp,.pdf,.eps' });
  const caption = Object.assign(document.createElement('input'), { type: 'text', value: 'Gambar Hasil Pengujian' });

  const presetSelect = customSelect([
    ...IMAGE_SIZES.map((size) => ({ value: size.id, label: size.label })),
    { value: 'custom', label: 'Ukuran bebas (geser slider)' },
  ]);

  const slider = Object.assign(document.createElement('input'), {
    type: 'range', min: '10', max: '100', step: '5', value: '100',
  });
  const sliderLabel = document.createElement('span');
  sliderLabel.className = 'hint';
  const preview = document.createElement('div');
  preview.className = 'image-preview';
  const status = document.createElement('div');
  status.className = 'hint';

  const updateLabel = () => {
    const percent = Number(slider.value);
    const preset = IMAGE_SIZES.find((x) => x.id === presetSelect.value);
    sliderLabel.textContent = preset ? `${preset.label} (${percent}%)` : `Lebar ${percent}% kolom`;
  };

  const renderPreview = () => {
    if (!uploaded || !/\.(png|jpe?g|gif|webp)$/i.test(uploaded.path)) {
      preview.innerHTML = '';
      return;
    }
    const img = document.createElement('img');
    img.src = `/api/asset?project=${encodeURIComponent(state.project)}&path=${encodeURIComponent(uploaded.path)}`;
    img.alt = 'preview';
    const percent = Number(slider.value);
    img.style.width = `${Math.max(8, Math.round((percent / 100) * 48))}%`;
    preview.innerHTML = '';
    preview.appendChild(img);
  };

  presetSelect.addEventListener('change', () => {
    const preset = IMAGE_SIZES.find((x) => x.id === presetSelect.value);
    if (preset) slider.value = String(preset.percent);
    updateLabel();
    renderPreview();
  });
  slider.addEventListener('input', () => {
    presetSelect.value = 'custom';
    updateLabel();
    renderPreview();
  });

  const result = await showDialog('Sisipkan gambar', {
    render(body) {
      const sizeWrap = document.createElement('div');
      sizeWrap.className = 'field';
      const sizeLabel = document.createElement('label');
      sizeLabel.textContent = 'Ukuran gambar';
      sizeWrap.append(sizeLabel, presetSelect, slider, sliderLabel);

      body.append(
        fieldRow('Pilih file gambar (PNG/JPG/PDF)', fileInput),
        fieldRow('Keterangan gambar', caption),
        sizeWrap,
        preview,
        status,
      );
      updateLabel();

      fileInput.addEventListener('change', async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        status.textContent = 'mengunggah...';
        try {
          uploaded = await uploadImage(file);
          status.textContent = `terunggah: ${uploaded.path} (${Math.round(file.size / 1024)} KB)`;
          renderPreview();
        } catch (error) {
          status.textContent = `gagal: ${error.message}`;
        }
      });
    },
    renderFocus() {
      fileInput.focus();
    },
    read() {
      const preset = IMAGE_SIZES.find((x) => x.id === presetSelect.value);
      return {
        caption: caption.value.trim(),
        width: preset ? preset.latex : percentToWidth(Number(slider.value)),
      };
    },
  });
  if (!result) return;
  if (!uploaded) {
    setStatus('pilih file gambar dulu', 'bad');
    return;
  }

  const lines = [
    tex('@begin{figure}[!t]'),
    `  ${tex('@centering')}`,
    `  ${tex('@includegraphics')}[width=${result.width}]{${uploaded.path}}`,
  ];
  if (result.caption) lines.push(`  ${tex('@caption')}{${result.caption}}`);
  lines.push(`  ${tex('@label')}{fig:gambar}`, tex('@end{figure}'), '');
  insertAtCursor(textarea, lines.join(String.fromCharCode(10)) + String.fromCharCode(10));
}

async function uploadImage(file) {
  if (!state.project) throw new Error('belum ada project');
  const form = new FormData();
  form.append('project', state.project);
  form.append('file', file);
  const res = await fetch('/api/upload', { method: 'POST', body: form });
  const body = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
  if (!res.ok || body.ok === false) throw new Error(body.error ?? `HTTP ${res.status}`);
  return body;
}

function enableImageDrop(textarea, container) {
  const hint = document.createElement('div');
  hint.className = 'drop-hint';
  hint.textContent = 'Lepaskan gambar di sini';
  container.appendChild(hint);

  const isFileDrag = (event) => [...(event.dataTransfer?.types ?? [])].includes('Files');

  container.addEventListener('dragover', (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    container.classList.add('dragging');
  });
  container.addEventListener('dragleave', (event) => {
    if (event.target !== container) return;
    container.classList.remove('dragging');
  });
  container.addEventListener('drop', async (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    container.classList.remove('dragging');
    const files = [...(event.dataTransfer?.files ?? [])].filter((file) =>
      file.type.startsWith('image/'),
    );
    if (files.length === 0) {
      setStatus('hanya file gambar yang didukung', 'bad');
      return;
    }
    for (const file of files) {
      try {
        setStatus(`mengunggah ${file.name}…`, '');
        const uploaded = await uploadImage(file);
        const name = uploaded.path.replace(/\.[^.]+$/, '');
        insertAtCursor(
          textarea,
          `\n\\begin{figure}[!t]\n  \\centering\n  \\includegraphics[width=\\columnwidth]{${uploaded.path}}\n  \\caption{${name}}\n  \\label{fig:${name}}\n\\end{figure}\n`,
        );
        setStatus(`gambar disisipkan: ${uploaded.path}`, 'ok');
      } catch (error) {
        setStatus(`gagal mengunggah: ${error.message}`, 'bad');
      }
    }
  });
}

function readSections() {
  return [...els.sectionsHost.querySelectorAll('.card')].map((card) => {
    const section = {
      title: card.querySelector('[data-key="title"]')?.value ?? '',
      body: card.querySelector('[data-key="body"]')?.value ?? '',
    };
    if (card.dataset.unnumbered === '1') section.unnumbered = true;
    return section;
  });
}

function makeSectionCard(section, index) {
  const card = document.createElement('div');
  card.className = 'card';
  card.dataset.kind = 'section';
  if (section?.unnumbered) card.dataset.unnumbered = '1';

  const titleWrap = document.createElement('div');
  titleWrap.className = 'field';
  const titleLabel = document.createElement('label');
  titleLabel.textContent = 'Judul bab';
  const titleInput = document.createElement('input');
  titleInput.type = 'text';
  titleInput.dataset.key = 'title';
  titleInput.placeholder = 'mis. Metode yang Diusulkan';
  titleInput.value = section?.title ?? '';
  titleInput.addEventListener('input', () => {
    renderOutline();
    scheduleMetaSave();
  });
  titleWrap.append(titleLabel, titleInput);

  const bodyWrap = document.createElement('div');
  bodyWrap.className = 'field';
  const bodyLabel = document.createElement('label');
  bodyLabel.textContent = 'Isi bab';
  const bodyInput = document.createElement('textarea');
  bodyInput.dataset.key = 'body';
  bodyInput.placeholder = 'Tulis isi bab di sini. Baris kosong = paragraf baru.';
  bodyInput.value = section?.body ?? '';
  bodyInput.addEventListener('input', scheduleMetaSave);
  const bodyHint = document.createElement('span');
  bodyHint.className = 'hint';
  bodyHint.textContent = 'Baris kosong memisahkan paragraf. Rumus: $x^2$, atau \\begin{equation}...\\end{equation}';
  const tb = makeInsertToolbar(bodyInput, bodyWrap);
  bodyWrap.append(bodyLabel, tb, bodyInput, bodyHint);

  enableImageDrop(bodyInput, bodyWrap);

  card.append(titleWrap, bodyWrap);
  return card;
}

function renderSections(sections) {
  els.sectionsHost.innerHTML = '';
  if (!sections?.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'Belum ada bab. Klik "+ Tambah bab" di outline.';
    els.sectionsHost.appendChild(empty);
    renderOutline();
    applyStage(['meta', 'authors', 'refs'].includes(state.activeStage) ? state.activeStage : 'meta');
    return;
  }
  sections.forEach((section, index) => els.sectionsHost.appendChild(makeSectionCard(section, index)));
  renderOutline();
  applyStage(state.activeStage ?? 'meta');
}

state.activeStage = 'meta';
state.formProject = '';

function stageTitle(stage) {
  if (stage === 'meta') return 'Info Artikel';
  if (stage === 'authors') return 'Penulis';
  if (stage === 'refs') return 'Referensi';
  const cards = [...els.sectionsHost.querySelectorAll('.card')];
  return cards[stage]?.querySelector('[data-key="title"]')?.value || `Bab ${stage + 1}`;
}

function renderOutline() {
  const outline = els.outline;
  if (!outline) return;
  outline.innerHTML = '';

  const mkLabel = (text) => {
    const label = document.createElement('div');
    label.className = 'outline-label';
    label.textContent = text;
    outline.appendChild(label);
  };

  const ICON_INFO = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/></svg>';
  const ICON_USERS = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
  const ICON_DOC = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>';
  const ICON_PLUS = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>';
  const mkItem = (label, stage, { numbered = false, index = 0, icon = '' } = {}) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'outline-item';
    item.dataset.stage = String(stage);
    if (icon) {
      const ic = document.createElement('span');
      ic.className = 'outline-icon';
      ic.innerHTML = icon;
      ic.setAttribute('aria-hidden', 'true');
      item.appendChild(ic);
    }
    if (numbered) {
      item.classList.add('outline-section');
      const num = document.createElement('span');
      num.className = 'outline-num';
      num.textContent = (index + 1) + '.';
      const text = document.createElement('span');
      text.className = 'outline-text';
      text.textContent = label;
      item.append(num, text);
    } else {
      const text = document.createElement('span');
      text.className = 'outline-text';
      text.textContent = label;
      item.appendChild(text);
    }
    item.title = label + ' (tarik atau pakai tombol untuk mengubah urutan)';
    item.addEventListener('click', () => applyStage(stage));
    if (numbered) {
      const mover = document.createElement('span');
      mover.className = 'outline-mover';
      const mkMove = (dir, svg, tip) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'move-btn';
        b.innerHTML = svg;
        b.title = tip;
        b.setAttribute('aria-label', tip);
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          const cardsNow = [...els.sectionsHost.querySelectorAll('.card')];
          const moved = cardsNow[index];
          if (!moved) return;
          if (dir < 0 && moved.previousElementSibling) els.sectionsHost.insertBefore(moved, moved.previousElementSibling);
          if (dir > 0 && moved.nextElementSibling) els.sectionsHost.insertBefore(moved.nextElementSibling, moved);
          applyStage(state.activeStage);
          scheduleMetaSave();
          renderOutline();
        });
        return b;
      };
      mover.append(
        mkMove(-1, '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19V5M5 12l7-7 7 7"/></svg>', 'Naikkan urutan'),
        mkMove(1, '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>', 'Turunkan urutan'),
      );
      item.appendChild(mover);
    }
    if (numbered) {
      item.draggable = true;
      item.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', String(index));
        e.dataTransfer.effectAllowed = 'move';
        item.classList.add('dragging');
      });
      item.addEventListener('dragend', () => item.classList.remove('dragging'));
      item.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        item.classList.add('drag-over');
      });
      item.addEventListener('dragleave', () => item.classList.remove('drag-over'));
      item.addEventListener('drop', (e) => {
        e.preventDefault();
        item.classList.remove('drag-over');
        const from = Number(e.dataTransfer.getData('text/plain'));
        const to = Number(item.dataset.stage);
        if (Number.isNaN(from) || from === to) return;
        const cardsNow = [...els.sectionsHost.querySelectorAll('.card')];
        const moved = cardsNow[from];
        if (!moved) return;
        if (from < to) els.sectionsHost.insertBefore(moved, cardsNow[to].nextElementSibling);
        else els.sectionsHost.insertBefore(moved, cardsNow[to]);
        applyStage(state.activeStage);
        scheduleMetaSave();
        renderOutline();
      });
    }
    outline.appendChild(item);
  };

  mkLabel('Dokumen');
  mkItem('Info Artikel', 'meta', { icon: ICON_INFO });
  mkItem('Penulis', 'authors', { icon: ICON_USERS });
  mkItem('Referensi', 'refs', { icon: TOOLBAR_ICONS.cite });

  mkLabel('Bab');
  const cards = [...els.sectionsHost.querySelectorAll('.card')];
  if (cards.length) {
    cards.forEach((card, index) => {
      mkItem(card.querySelector('[data-key="title"]')?.value || ('Bab ' + (index + 1)), index, { numbered: true, index, icon: ICON_DOC });
    });
  } else {
    const empty = document.createElement('div');
    empty.className = 'outline-empty';
    empty.textContent = 'Belum ada bab';
    outline.appendChild(empty);
  }

  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'outline-item outline-add';
  add.innerHTML = `${ICON_PLUS}<span>Tambah bab</span>`;
  add.addEventListener('click', () => {
    addSection();
  });
  outline.appendChild(add);

  [...outline.querySelectorAll('.outline-item')].forEach((item) => {
    const active = String(state.activeStage) === item.dataset.stage;
    item.classList.toggle('active', active);
    if (active) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  });
}
function applyStage(stage) {
  state.activeStage = stage;
  const isSection = typeof stage === 'number';
  els.formStage.dataset.activeStage = isSection ? 'section' : 'plain';

  for (const group of els.stageGroups) {
    group.hidden =
      group.dataset.stage === 'sections' ? !isSection : group.dataset.stage !== stage;
  }
  els.metaForm.hidden = stage !== 'meta';

  const cards = [...els.sectionsHost.querySelectorAll('.card')];
  cards.forEach((card, index) => {
    const active = isSection && index === stage;
    card.classList.toggle('stage-hidden', !active);
    card.querySelector('.toolbar')?.setAttribute('aria-hidden', String(!active));
  });
  const stageTitle = document.getElementById('stage-title');
  if (stageTitle) stageTitle.textContent = isSection ? `Bab ${stage + 1} dari ${cards.length}` : 'Bab';
  if (els.deleteSection) els.deleteSection.hidden = !isSection;

  renderOutline();
}

let metaTimer = null;
let compileTimer = null;

function scheduleMetaSave() {
  clearTimeout(metaTimer);
  metaTimer = setTimeout(async () => {
    const snapshot = currentSnapshot();
    const changed = snapshot !== state.lastSavedSnapshot;
    if (!changed) return;
    const saved = await saveMeta();
    if (saved) queueAutoCompile(snapshot);
  }, 500);
}

function queueAutoCompile(snapshot) {
  if (snapshot === state.compiledSnapshot) return;
  clearTimeout(compileTimer);
  compileTimer = setTimeout(runCompile, 100);
}

async function saveMeta() {
  const project = state.formProject;
  if (!project || !state.hasMeta) return false;
  try {
    await api('/api/meta', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project, meta: formValues() }),
    });
    state.lastSavedSnapshot = currentSnapshot();
    return true;
  } catch (error) {
    setStatus(error.message, 'bad');
    return false;
  }
}

async function loadMeta() {
  if (!state.project) return;
  const project = state.project;
  try {
    const result = await api(`/api/meta?project=${encodeURIComponent(project)}`);
    if (project !== state.project) return;
    if (result.fields?.length) state.fields = result.fields;
    if (result.authorFields?.length) state.authorFields = result.authorFields;
    state.hasMeta = Boolean(result.exists);
    state.metaTemplate = result.meta?.template ?? null;
    buildForm(state.fields, result.meta);
    state.activeStage = 'meta';
    renderAuthors(result.meta?.authors);
    renderReferences(result.meta?.references);
    renderSections(result.meta?.sections);
    setFormEnabled(state.hasMeta);
    state.formProject = state.hasMeta ? project : '';
    state.lastSavedSnapshot = currentSnapshot();
    state.compiledSnapshot = null;
    els.formNote.hidden = state.hasMeta;
    els.formNote.textContent = state.hasMeta
      ? ''
      : 'Project ini dibuat sebelum ada formulir, jadi judul/penulis di main.tex ditulis manual. Buat project baru untuk memakai formulir.';
  } catch (error) {
    els.formNote.hidden = false;
    els.formNote.textContent = `Gagal memuat data artikel: ${error.message}`;
  }
}

async function loadTemplates() {
  const { templates, fields, authorFields } = await api('/api/templates');
  if (fields?.length) state.fields = fields;
  if (authorFields?.length) state.authorFields = authorFields;
  state.templates = templates;
}

async function loadProjects(preferred) {
  const { projects } = await api('/api/projects');
  renderProjectOptions(projects);
  const wanted = preferred ?? state.project;
  state.project = projects.some((p) => p.name === wanted) ? wanted : (projects[0]?.name ?? '');
  setProjectLabel(state.project);
  markActiveProject();
  els.deleteProject.disabled = !state.project;
  localStorage.setItem('webtex.project', state.project);
  syncEmptyState();
}

function syncEmptyState() {
  const empty = !state.project;
  document.body.classList.toggle('no-project', empty);
  els.welcome.hidden = !empty;
  els.download.disabled = empty;
  if (empty) els.compile.disabled = true;
  else if (!compiling) els.compile.disabled = false;
}

function setBootStatus(text) {
  const status = document.getElementById('boot-status');
  if (status) status.textContent = text;
}

async function checkSystem() {
  try {
    const health = await api('/api/health');
    const setup = /^Win/i.test(navigator.platform) ? 'setup.bat' : 'sh setup.sh';
    const problem = !health.engine
      ? `LaTeX belum terinstall di komputer ini, jadi PDF belum bisa dibuat. Jalankan ${setup} lalu buka WebTex lagi.`
      : !health.ieeetran
        ? `Package IEEEtran belum terinstall, jadi PDF belum bisa dibuat. Jalankan ${setup} lalu buka WebTex lagi.`
        : '';
    els.banner.textContent = problem;
    els.banner.hidden = !problem;
  } catch {
    els.banner.hidden = true;
  }
}

function renderProjectOptions(projects) {
  const menu = els.projectMenu;
  if (!menu) return;
  menu.innerHTML = '';
  for (const project of projects) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'project-option';
    item.dataset.value = project.name;
    item.setAttribute('role', 'option');
    item.textContent = project.name;
    menu.appendChild(item);
  }
}

function setProjectLabel(name) {
  document.title = name ? `${name} - WebTex` : 'WebTex - Editor paper ilmiah';
  const label = els.projectSelect.querySelector('.project-label');
  if (label) label.textContent = name || 'belum ada';
  else els.projectSelect.textContent = name || 'belum ada';
}

function markActiveProject() {
  [...(els.projectMenu?.children ?? [])].forEach((item) => {
    item.classList.toggle('selected', item.dataset.value === state.project);
  });
}

function toggleProjectMenu(force) {
  const open = force ?? !els.projectSelect.classList.contains('open');
  els.projectSelect.classList.toggle('open', open);
  if (els.projectMenu) els.projectMenu.hidden = !open;
}

async function openProject(name) {
  hideHome();
  clearTimeout(metaTimer);
  clearTimeout(compileTimer);
  if (state.formProject && currentSnapshot() !== state.lastSavedSnapshot) await saveMeta();
  state.formProject = '';
  state.project = name;
  state.pages = null;
  localStorage.setItem('webtex.project', name);
  setProjectLabel(name);
  markActiveProject();
  await loadMeta();
  await syncPreviewWithServer();
  runCompile();
}

async function syncPreviewWithServer() {
  if (!state.project) return;
  try {
    const status = await api(`/api/pdf-status?project=${encodeURIComponent(state.project)}`);
    if (status.exists) {
      state.pages = status.pages ?? state.pages;
      await refreshPreview();
      showPreviewError(null);
      return;
    }
  } catch {
  }
  els.preview.removeAttribute('src');
  shownZoom = null;
  showPreviewEmpty('Belum ada PDF. Klik Compile untuk membuatnya.');
}

function showPreviewEmpty(message) {
  els.errorStrip.hidden = true;
  els.previewEmpty.hidden = !message;
  els.previewEmpty.textContent = message ?? '';
}

const ZOOM_KEY = 'webtex.zoom';
const PAGE_WIDTH_PX = 816;
const PAGE_HEIGHT_PX = 1056;
const MIN_ZOOM = 30;
const MIN_FIT_ZOOM = 65;
const MAX_ZOOM = 300;
state.zoom = Number(localStorage.getItem(ZOOM_KEY)) || null;
state.pages = null;

const nativeMode = () => !state.pages;
const fitPercent = () => Math.max(MIN_FIT_ZOOM, Math.floor(((els.previewScroll.clientWidth - 48) / PAGE_WIDTH_PX) * 100));
const currentZoom = () => state.zoom ?? fitPercent();
const docWidth = (zoom) => Math.max(els.previewScroll.clientWidth, Math.round((PAGE_WIDTH_PX * zoom) / 100) + 24);
const docHeight = (zoom) => Math.round(3 + (state.pages * PAGE_HEIGHT_PX * zoom) / 100 + (state.pages - 1) * (2 + 0.12 * zoom) + 12);

function pdfUrl(zoom) {
  return `/pdf?project=${encodeURIComponent(state.project)}&v=${Date.now()}#toolbar=0&navpanes=0&zoom=${zoom}`;
}

let shownZoom = null;
let zoomTimer = null;
let pendingFrame = null;

function renderZoomLabel() {
  els.zoomLabel.textContent = `${Math.round(currentZoom())}%`;
}

function sizeFrame(frame, zoom) {
  const width = docWidth(zoom);
  frame.style.width = `${width}px`;
  frame.style.height = `${docHeight(zoom)}px`;
  frame.style.marginLeft = `${-width / 2}px`;
}

function layoutPreview() {
  els.previewScroll.classList.toggle('native', nativeMode());
  if (nativeMode()) return;
  const zoom = currentZoom();
  els.previewSizer.style.width = `${docWidth(zoom)}px`;
  els.previewSizer.style.height = `${docHeight(zoom)}px`;
  if (!shownZoom) return;
  sizeFrame(els.preview, shownZoom);
  els.preview.style.transform = `scale(${zoom / shownZoom})`;
}

function scheduleZoomReload() {
  clearTimeout(zoomTimer);
  zoomTimer = setTimeout(refreshPreview, 300);
}

function setZoom(next, anchor) {
  const scroller = els.previewScroll;
  const ax = anchor?.x ?? scroller.clientWidth / 2;
  const ay = anchor?.y ?? scroller.clientHeight / 2;
  const before = {
    width: els.previewSizer.offsetWidth,
    height: els.previewSizer.offsetHeight,
    x: scroller.scrollLeft + ax,
    y: scroller.scrollTop + ay,
  };
  state.zoom = next === null ? null : Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next));
  if (state.zoom) localStorage.setItem(ZOOM_KEY, String(Math.round(state.zoom)));
  else localStorage.removeItem(ZOOM_KEY);
  renderZoomLabel();
  if (!els.preview.getAttribute('src')) return;
  if (nativeMode()) {
    scheduleZoomReload();
    return;
  }
  layoutPreview();
  scroller.scrollLeft = (before.x * els.previewSizer.offsetWidth) / before.width - ax;
  scroller.scrollTop = (before.y * els.previewSizer.offsetHeight) / before.height - ay;
  scheduleZoomReload();
}

function refreshPreview() {
  if (!state.project) return;
  const zoom = Math.round(currentZoom());
  const url = pdfUrl(zoom);
  return new Promise((resolve) => {
    const current = els.preview;
    if (!current.getAttribute('src')) {
      shownZoom = zoom;
      sizeFrame(current, zoom);
      layoutPreview();
      renderZoomLabel();
      current.addEventListener('load', () => resolve(), { once: true });
      current.src = url;
      setTimeout(resolve, 4000);
      return;
    }
    pendingFrame?.remove();
    const next = document.createElement('iframe');
    next.title = current.title;
    sizeFrame(next, zoom);
    let done = false;
    const swapIn = () => {
      if (done) return;
      done = true;
      if (pendingFrame === next) pendingFrame = null;
      if (next.isConnected) {
        const old = els.preview;
        old.removeAttribute('id');
        old.style.transition = 'opacity 180ms ease-out';
        old.style.opacity = '0';
        setTimeout(() => old.remove(), 220);
        next.id = 'preview';
        els.preview = next;
        shownZoom = zoom;
        layoutPreview();
        renderZoomLabel();
        if (Math.abs(currentZoom() / zoom - 1) > 0.01) scheduleZoomReload();
      }
      resolve();
    };
    next.addEventListener('load', () => setTimeout(swapIn, 160), { once: true });
    setTimeout(swapIn, 4000);
    pendingFrame = next;
    current.before(next);
    next.src = url;
  });
}

function setBusy(busy, text) {
  const hasPdf = Boolean(els.preview.getAttribute('src'));
  els.loading.hidden = !(busy && !hasPdf);
  els.progress.hidden = !busy;
  if (text) els.loadingText.textContent = text;
}

function showPreviewError(message) {
  els.errorStrip.hidden = !message;
  els.errorStrip.textContent = message ?? '';
}

let compiling = false;

let pendingCompile = false;
let compileSeq = 0;

async function runCompile() {
  if (!state.project || document.body.classList.contains('at-home')) return;

  if (compiling) {
    pendingCompile = true;
    return;
  }

  compiling = true;
  els.compile.disabled = true;
  els.compile.querySelector('span').textContent = 'Compiling…';
  const seq = ++compileSeq;
  setBusy(true, 'Menyiapkan…');

  try {
    if (state.hasMeta) await saveMeta();
    const snapshot = currentSnapshot();

    setBusy(true, 'Compiling…');
    const result = await api('/api/compile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: state.project, main: 'main.tex' }),
    });
    els.log.textContent = result.log ?? '';

    if (result.ok) {
      state.pages = result.pages ?? state.pages;
      showPreviewError(null);
      showPreviewEmpty(null);
      setBusy(true, 'Memuat PDF…');
      await refreshPreview();
      state.compiledSnapshot = snapshot;
      if (result.missingCitations?.length) setStatusSticky(`Sitasi tanpa referensi: ${result.missingCitations.join(', ')}. Cek menu Referensi.`, 'bad', 8000);
    } else {
      showPreviewError(result.error ?? 'Compile gagal, lihat log.');
    }
  } catch (error) {
    showPreviewError(error.message);
    setStatus(error.message, 'bad');
  } finally {
    if (seq === compileSeq) {
      compiling = false;
      els.compile.disabled = false;
      els.compile.querySelector('span').textContent = 'Compile';
      setBusy(false);
    }
    if (pendingCompile) {
      pendingCompile = false;
      clearTimeout(compileTimer);
      compileTimer = setTimeout(runCompile, 150);
    }
  }
}

if (!state.sidebar) document.body.classList.add('sidebar-collapsed');
requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('animate-ui')));
els.projectSelect?.addEventListener('click', () => toggleProjectMenu());
const toggleSidebar = () => {
  const collapsed = document.body.classList.toggle('sidebar-collapsed');
  localStorage.setItem('webtex.sidebar', collapsed ? 'off' : 'on');
};
$('main-menu').addEventListener('click', toggleSidebar);
$('open-sidebar').addEventListener('click', toggleSidebar);
els.projectMenu?.addEventListener('click', async (event) => {
  const item = event.target.closest('.project-option');
  if (!item) return;
  toggleProjectMenu(false);
  if (item.dataset.value === state.project) return;
  try {
    setStatus('memuat…', '');
    await openProject(item.dataset.value);
    hideBootLoading();
  } catch (error) {
    setStatus(error.message, 'bad');
  }
});
document.addEventListener('click', (event) => {
  if (!event.target.closest('.project-wrap')) toggleProjectMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') toggleProjectMenu(false);
});
document.addEventListener('click', (event) => {
  for (const panel of document.querySelectorAll('.symbol-panel:not([hidden])')) {
    if (!panel.parentElement.contains(event.target)) panel.hidden = true;
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  for (const panel of document.querySelectorAll('.symbol-panel:not([hidden])')) panel.hidden = true;
});

els.deleteProject.addEventListener('click', async () => {
  if (!state.project) return;
  const name = state.project;
  const confirmed = await showDialog(`Hapus project "${name}"?`, {
    confirmLabel: 'Hapus',
    confirmClass: 'danger',
    render(body) {
      const warn = document.createElement('p');
      warn.className = 'hint';
      warn.textContent =
        'Seluruh file project (main.tex, gambar, hasil compile) akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.';
      body.appendChild(warn);
    },
    read() {
      return { confirmed: true };
    },
  });
  if (!confirmed) return;
  try {
    await api(`/api/projects/${encodeURIComponent(name)}`, { method: 'DELETE' });
    state.formProject = '';
    state.project = '';
    await loadProjects();
    if (state.project) {
      await openProject(state.project);
      setStatusSticky(`project "${name}" dihapus`, 'ok');
    } else {
      els.metaForm.innerHTML = '';
      els.authorsHost.innerHTML = '';
      els.sectionsHost.innerHTML = '';
      els.preview.removeAttribute('src');
      setStatusSticky(`project "${name}" dihapus · belum ada project lain`, 'ok');
    }
  } catch (error) {
    setStatus(error.message, 'bad');
  }
});

const SPLIT_KEY = 'webtex.split';
const clampSplit = (percent) => Math.min(80, Math.max(20, percent));

function applySplit(percent) {
  const value = clampSplit(percent);
  document.documentElement.style.setProperty('--editor-width', `${value}%`);
  localStorage.setItem(SPLIT_KEY, String(value));
  return value;
}

applySplit(Number(localStorage.getItem(SPLIT_KEY)) || 50);

const PRESET_KEY = 'webtex.view-mode';

function applyPreset(value, { save = true } = {}) {
  applySplit(value);
  els.presets.forEach((btn) => btn.classList.toggle('active', Number(btn.dataset.split) === Number(value)));
  if (save) localStorage.setItem(PRESET_KEY, String(value));
}

els.presets.forEach((btn) => {
  btn.addEventListener('click', () => applyPreset(Number(btn.dataset.split)));
});
const savedPreset = localStorage.getItem(PRESET_KEY);
if (savedPreset) applyPreset(Number(savedPreset), { save: false });

let dragging = false;

function splitRatio(clientX, clientY) {
  const rect = els.workspace.getBoundingClientRect();
  const vertical = window.matchMedia('(max-width: 900px)').matches;
  const pos = vertical ? clientY - rect.top : clientX - rect.left;
  const total = vertical ? rect.height : rect.width;
  return (pos / total) * 100;
}

let dragOverlay = null;

function showDragOverlay() {
  if (dragOverlay) return;
  dragOverlay = document.createElement('div');
  dragOverlay.className = 'drag-overlay';
  document.body.appendChild(dragOverlay);
}

function hideDragOverlay() {
  dragOverlay?.remove();
  dragOverlay = null;
}

function startDrag(event) {
  event.preventDefault();
  dragging = true;
  els.splitter.classList.add('dragging');
  document.body.style.cursor = 'col-resize';
  showDragOverlay();
}

function moveDrag(event) {
  if (!dragging) return;
  applySplit(splitRatio(event.clientX, event.clientY));
  els.presets.forEach((btn) => btn.classList.remove('active'));
  localStorage.removeItem(PRESET_KEY);
}

function endDrag() {
  if (!dragging) return;
  dragging = false;
  els.splitter.classList.remove('dragging');
  document.body.style.cursor = '';
  hideDragOverlay();
}

els.splitter?.addEventListener('pointerdown', (event) => {
  startDrag(event);
  els.splitter.setPointerCapture?.(event.pointerId);
});

els.splitter?.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  applySplit(splitRatio(event.clientX, event.clientY));
});

els.splitter?.addEventListener('pointerup', endDrag);
els.splitter?.addEventListener('pointercancel', endDrag);

els.splitter?.addEventListener('mousedown', startDrag);
window.addEventListener('mousemove', moveDrag, true);
window.addEventListener('mouseup', endDrag, true);

els.splitter?.addEventListener(
  'touchstart',
  (event) => {
    startDrag(event);
    const onTouchMove = (e) => moveDrag(e.touches[0]);
    const onTouchEnd = () => {
      endDrag();
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('touchend', onTouchEnd);
    };
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('touchend', onTouchEnd);
  },
  { passive: false },
);

els.splitter?.addEventListener('keydown', (event) => {
  const current = Number(localStorage.getItem(SPLIT_KEY)) || 50;
  if (event.key === 'ArrowLeft') { applySplit(current - 2); event.preventDefault(); }
  if (event.key === 'ArrowRight') { applySplit(current + 2); event.preventDefault(); }
});

els.previewFull?.addEventListener('click', () => {
  const max = els.workspace.classList.toggle('preview-max');
  els.previewFull.classList.toggle('max-icon', max);
  els.previewFull.title = max ? 'Kembalikan tata letak' : 'Perbesar preview';
  if (!max) applySplit(Number(localStorage.getItem(SPLIT_KEY)) || 50);
});

els.compile.addEventListener('click', runCompile);
els.welcomeCreate.addEventListener('click', () => els.newProject.click());
window.addEventListener('beforeunload', (event) => {
  if (!state.hasMeta || state.lastSavedSnapshot === currentSnapshot()) return;
  event.preventDefault();
  event.returnValue = '';
});
els.zoomIn.addEventListener('click', () => setZoom(currentZoom() * 1.25));
els.zoomOut.addEventListener('click', () => setZoom(currentZoom() * 0.8));
els.zoomLabel.addEventListener('click', () => setZoom(null));
els.previewScroll.addEventListener(
  'wheel',
  (event) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const rect = els.previewScroll.getBoundingClientRect();
    setZoom(currentZoom() * Math.exp(-event.deltaY * 0.0025), { x: event.clientX - rect.left, y: event.clientY - rect.top });
  },
  { passive: false },
);
new ResizeObserver(() => {
  renderZoomLabel();
  if (!els.preview.getAttribute('src')) return;
  layoutPreview();
  if (state.zoom === null && shownZoom && Math.abs(fitPercent() / shownZoom - 1) > 0.02) scheduleZoomReload();
}).observe(els.previewScroll);
renderZoomLabel();
document.addEventListener('keydown', (event) => {
  if (!(event.ctrlKey || event.metaKey)) return;
  if (event.key.toLowerCase() === 's' || event.key === 'Enter') {
    event.preventDefault();
    runCompile();
  }
});

async function downloadFile(url, filename) {
  const response = await fetch(url);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? `HTTP ${response.status}`);
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(await response.blob());
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

async function downloadAs(format) {
  if (!state.project) return;
  try {
    if (state.hasMeta) await saveMeta();
    const project = encodeURIComponent(state.project);
    if (format === 'pdf') {
      if (state.compiledSnapshot !== currentSnapshot()) await runCompile();
      if (state.compiledSnapshot !== currentSnapshot()) throw new Error('compile gagal, PDF belum bisa didownload');
      await downloadFile(`/pdf?project=${project}&download=1`, `${state.project}.pdf`);
    } else if (format === 'zip') {
      await downloadFile(`/api/backup?project=${project}`, `${state.project}-backup.zip`);
    } else {
      setStatus('menyiapkan file Word…', '');
      await downloadFile(`/api/docx?project=${project}`, `${state.project}.docx`);
    }
    setStatus(`${{ pdf: 'PDF', docx: 'Word', zip: 'Backup' }[format]} didownload`, 'ok');
  } catch (error) {
    setStatus(error.message, 'bad');
  }
}

els.download.addEventListener('click', () => {
  els.downloadMenu.hidden = !els.downloadMenu.hidden;
});
els.downloadMenu.addEventListener('click', (event) => {
  const item = event.target.closest('[data-format]');
  if (!item) return;
  els.downloadMenu.hidden = true;
  downloadAs(item.dataset.format);
});
document.addEventListener('click', (event) => {
  if (!event.target.closest('#download-wrap')) els.downloadMenu.hidden = true;
});

els.logToggle?.addEventListener('click', () => {
  els.log.hidden = !els.log.hidden;
});

els.addAuthor.addEventListener('click', () => {
  const cards = els.authorsHost.querySelectorAll('.card');
  els.authorsHost.appendChild(makeAuthorCard({}, cards.length));
  els.authorsHost.lastElementChild.querySelector('input')?.focus();
  scheduleMetaSave();
});

els.addReference.addEventListener('click', () => {
  els.referencesHost.appendChild(makeReferenceCard({}));
  syncReferences();
  els.referencesHost.lastElementChild.querySelector('textarea').focus();
  scheduleMetaSave();
});

els.deleteSection?.addEventListener('click', async () => {
  if (typeof state.activeStage !== 'number') return;
  const cards = [...els.sectionsHost.querySelectorAll('.card')];
  const target = cards[state.activeStage];
  if (!target) return;
  const title = target.querySelector('[data-key="title"]')?.value?.trim() || `Bab ${state.activeStage + 1}`;
  const confirmed = await showDialog(`Hapus "${title}"?`, {
    confirmLabel: 'Hapus',
    confirmClass: 'danger',
    render(body) {
      const warn = document.createElement('p');
      warn.className = 'hint';
      warn.textContent = 'Bab ini akan dihapus dari artikel. Isi yang sudah ditulis tidak bisa dikembalikan.';
      body.appendChild(warn);
    },
    read() {
      return { confirmed: true };
    },
  });
  if (!confirmed) return;
  target.remove();
  const count = els.sectionsHost.querySelectorAll('.card').length;
  applyStage(count ? Math.min(state.activeStage, count - 1) : 'meta');
  renderOutline();
  scheduleMetaSave();
  setStatus(`bab "${title}" dihapus`, 'ok');
});
function addSection() {
  els.sectionsHost.querySelector('.empty')?.remove();
  const cards = els.sectionsHost.querySelectorAll('.card');
  const card = makeSectionCard({}, cards.length);
  els.sectionsHost.appendChild(card);
  applyStage(cards.length);
  card.querySelector('[data-key="title"]')?.focus();
  scheduleMetaSave();
}
els.addSection?.addEventListener('click', addSection);

els.newProject.addEventListener('click', async () => {
  const nameInput = Object.assign(document.createElement('input'), {
    type: 'text',
    placeholder: 'mis. skripsi',
  });

  const templateSelect = customSelect(state.templates.map((template) => ({ value: template.id, label: template.label })));

  const values = await showDialog('Project baru', {
    confirmLabel: 'Buat',
    render(body) {
      const hint = document.createElement('p');
      hint.className = 'hint';
      const showHint = () => {
        hint.textContent = state.templates.find((template) => template.id === templateSelect.value)?.description ?? '';
      };
      templateSelect.addEventListener('change', showHint);
      showHint();
      body.append(fieldRow('Nama project (huruf/angka/-/_)', nameInput), fieldRow('Template', templateSelect), hint);
    },
    renderFocus() {
      nameInput.focus();
    },
    read() {
      return { name: nameInput.value.trim(), template: templateSelect.value };
    },
  });
  if (!values || !values.name) return;

  try {
    const result = await api('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: values.name, template: values.template }),
    });
    await loadProjects(values.name);
    await openProject(values.name);
    setStatus(`project dibuat · ${result.template}`, 'ok');
  } catch (error) {
    setStatus(error.message, 'bad');
  }
});

const homeEls = {
  root: $('home'),
  grid: $('home-grid'),
  search: $('home-search'),
  sortHost: $('home-sort-host'),
  sub: $('home-sub'),
  restore: $('home-restore'),
  restoreFile: $('home-restore-file'),
};
const homeSort = customSelect([
  { value: 'recent', label: 'Terbaru' },
  { value: 'name', label: 'Nama A-Z' },
]);
homeEls.sortHost.appendChild(homeSort);
let homeProjects = [];
const PROJECT_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const relativeTime = new Intl.RelativeTimeFormat('id', { numeric: 'auto' });

function timeAgo(iso) {
  const seconds = Math.round((Date.parse(iso) - Date.now()) / 1000);
  for (const [unit, size] of [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]]) {
    if (Math.abs(seconds) >= size) return relativeTime.format(Math.round(seconds / size), unit);
  }
  return 'baru saja';
}

const thumbObserver = new IntersectionObserver(
  (items) => {
    for (const item of items) {
      const thumb = item.target;
      const frame = thumb.querySelector('iframe');
      if (item.isIntersecting && !frame && thumb.dataset.src) {
        const created = document.createElement('iframe');
        created.tabIndex = -1;
        created.setAttribute('aria-hidden', 'true');
        created.style.transform = `scale(${thumb.clientWidth / 816})`;
        created.src = thumb.dataset.src;
        thumb.appendChild(created);
      } else if (!item.isIntersecting && frame) {
        frame.remove();
      }
    }
  },
  { root: homeEls.root, rootMargin: '240px' },
);

const HOME_ICONS = {
  plus: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>',
  file: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>',
  more: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
};

function closeHomeMenus() {
  for (const card of homeEls.grid.querySelectorAll('.home-card.menu-open')) {
    card.classList.remove('menu-open');
    card.querySelector('.dropdown-menu').hidden = true;
  }
}

function makeHomeCard(project) {
  const card = document.createElement('article');
  card.className = 'home-card';
  card.tabIndex = 0;
  card.dataset.name = project.name;

  const thumb = document.createElement('div');
  thumb.className = 'home-thumb';
  if (project.hasPdf) {
    thumb.dataset.src = `/pdf?project=${encodeURIComponent(project.name)}&v=${Date.parse(project.updatedAt)}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`;
  } else {
    thumb.innerHTML = `${HOME_ICONS.file}<span>Belum ada PDF</span>`;
  }

  const body = document.createElement('div');
  body.className = 'home-body';
  const title = document.createElement('h3');
  title.className = 'home-title';
  title.textContent = project.title || project.name;
  title.title = project.title || project.name;
  const template = state.templates.find((item) => item.id === project.template)?.label;
  const meta = document.createElement('div');
  meta.className = 'home-meta';
  meta.textContent = [project.name, template].filter(Boolean).join(' \u00b7 ');
  const time = document.createElement('div');
  time.className = 'home-meta';
  time.textContent = `Diedit ${timeAgo(project.updatedAt)}`;
  body.append(title, meta, time);

  const menuButton = document.createElement('button');
  menuButton.type = 'button';
  menuButton.className = 'home-menu-btn';
  menuButton.title = 'Menu project';
  menuButton.setAttribute('aria-label', `Menu project ${project.name}`);
  menuButton.innerHTML = HOME_ICONS.more;

  const menu = document.createElement('ul');
  menu.className = 'dropdown-menu';
  menu.hidden = true;
  for (const [action, label] of [['open', 'Buka'], ['rename', 'Ganti nama'], ['duplicate', 'Duplikat'], ['backup', 'Backup (.zip)'], ['delete', 'Hapus']]) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'project-option';
    if (action === 'delete') button.classList.add('danger-option');
    button.dataset.action = action;
    button.textContent = label;
    item.appendChild(button);
    menu.appendChild(item);
  }

  menuButton.addEventListener('click', () => {
    const wasOpen = card.classList.contains('menu-open');
    closeHomeMenus();
    card.classList.toggle('menu-open', !wasOpen);
    menu.hidden = wasOpen;
  });
  menu.addEventListener('click', (event) => {
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (!action) return;
    closeHomeMenus();
    runHomeAction(action, project);
  });
  card.addEventListener('click', (event) => {
    if (event.target.closest('.home-menu-btn, .dropdown-menu')) return;
    enterProject(project.name);
  });
  card.addEventListener('keydown', (event) => {
    if (event.target === card && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      enterProject(project.name);
    }
  });

  card.append(thumb, body, menuButton, menu);
  return card;
}

function renderHomeGrid() {
  thumbObserver.disconnect();
  homeEls.grid.innerHTML = '';

  const create = document.createElement('article');
  create.className = 'home-card home-new';
  create.tabIndex = 0;
  create.innerHTML = `${HOME_ICONS.plus}<span>Project baru</span>`;
  const startCreate = () => els.newProject.click();
  create.addEventListener('click', startCreate);
  create.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      startCreate();
    }
  });
  homeEls.grid.appendChild(create);

  const query = homeEls.search.value.trim().toLowerCase();
  const shown = homeProjects
    .filter((project) => !query || `${project.name} ${project.title}`.toLowerCase().includes(query))
    .sort((a, b) => (homeSort.value === 'name' ? a.name.localeCompare(b.name) : b.updatedAt.localeCompare(a.updatedAt)));
  for (const project of shown) homeEls.grid.appendChild(makeHomeCard(project));
  if (query && !shown.length) {
    const none = document.createElement('p');
    none.className = 'empty home-empty';
    none.textContent = 'Tidak ada project yang cocok.';
    homeEls.grid.appendChild(none);
  }
  for (const thumb of homeEls.grid.querySelectorAll('.home-thumb')) thumbObserver.observe(thumb);

  homeEls.sub.textContent = `${homeProjects.length} project`;
}

async function renderHome() {
  try {
    const { projects } = await api('/api/projects');
    homeProjects = projects;
    renderHomeGrid();
  } catch (error) {
    setStatus(error.message, 'bad');
  }
}

async function showHome() {
  clearTimeout(metaTimer);
  clearTimeout(compileTimer);
  if (state.formProject && currentSnapshot() !== state.lastSavedSnapshot) await saveMeta();
  toggleProjectMenu(false);
  document.body.classList.add('at-home');
  homeEls.root.hidden = false;
  document.title = 'WebTex - Home';
  await renderHome();
}

function hideHome() {
  if (homeEls.root.hidden) return;
  document.body.classList.remove('at-home');
  homeEls.root.hidden = true;
  thumbObserver.disconnect();
  homeEls.grid.innerHTML = '';
  setProjectLabel(state.project);
}

async function enterProject(name) {
  try {
    if (name === state.project && state.formProject === name) {
      hideHome();
      return;
    }
    await openProject(name);
  } catch (error) {
    setStatus(error.message, 'bad');
  }
}

async function renameProjectFlow(project) {
  const input = Object.assign(document.createElement('input'), { type: 'text', value: project.name });
  const values = await showDialog('Ganti nama project', {
    confirmLabel: 'Simpan',
    render(body) {
      body.append(fieldRow('Nama baru (huruf/angka/-/_)', input));
    },
    renderFocus() {
      input.focus();
      input.select();
    },
    read() {
      return { name: input.value.trim() };
    },
  });
  if (!values?.name || values.name === project.name) return;
  if (!PROJECT_NAME_PATTERN.test(values.name)) {
    setStatus('Nama hanya boleh huruf, angka, titik, - dan _ (maksimal 64 karakter).', 'bad');
    return;
  }
  try {
    await api(`/api/projects/${encodeURIComponent(project.name)}/rename`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: values.name }),
    });
    if (state.project === project.name) {
      state.project = values.name;
      state.formProject = '';
    }
    if (localStorage.getItem('webtex.project') === project.name) localStorage.setItem('webtex.project', values.name);
    await loadProjects();
    await renderHome();
    setStatusSticky(`Nama project diganti jadi "${values.name}"`, 'ok');
  } catch (error) {
    setStatus(error.message, 'bad');
  }
}

async function deleteProjectFromHome(project) {
  const confirmed = await showDialog(`Hapus project "${project.name}"?`, {
    confirmLabel: 'Hapus',
    confirmClass: 'danger',
    render(body) {
      const warn = document.createElement('p');
      warn.className = 'hint';
      warn.textContent = 'Seluruh file project (main.tex, gambar, hasil compile) akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.';
      body.appendChild(warn);
    },
    read() {
      return { confirmed: true };
    },
  });
  if (!confirmed) return;
  try {
    await api(`/api/projects/${encodeURIComponent(project.name)}`, { method: 'DELETE' });
    if (state.project === project.name) {
      state.formProject = '';
      state.project = '';
    }
    await loadProjects();
    if (!state.project) {
      hideHome();
      return;
    }
    await renderHome();
    setStatusSticky(`Project "${project.name}" dihapus`, 'ok');
  } catch (error) {
    setStatus(error.message, 'bad');
  }
}

async function runHomeAction(action, project) {
  const name = encodeURIComponent(project.name);
  try {
    if (action === 'open') await enterProject(project.name);
    else if (action === 'rename') await renameProjectFlow(project);
    else if (action === 'delete') await deleteProjectFromHome(project);
    else if (action === 'backup') await downloadFile(`/api/backup?project=${name}`, `${project.name}-backup.zip`);
    else if (action === 'duplicate') {
      const result = await api(`/api/projects/${name}/duplicate`, { method: 'POST' });
      await loadProjects();
      await renderHome();
      setStatusSticky(`Duplikat dibuat: "${result.project}"`, 'ok');
    }
  } catch (error) {
    setStatus(error.message, 'bad');
  }
}

$('home-button').addEventListener('click', () => {
  if (homeEls.root.hidden) showHome();
});
homeEls.search.addEventListener('input', renderHomeGrid);
homeSort.addEventListener('change', renderHomeGrid);
homeEls.restore.addEventListener('click', () => homeEls.restoreFile.click());
homeEls.restoreFile.addEventListener('change', async () => {
  const file = homeEls.restoreFile.files?.[0];
  homeEls.restoreFile.value = '';
  if (!file) return;
  try {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/restore', { method: 'POST', body: form });
    const body = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
    if (!res.ok || body.ok === false) throw new Error(body.error ?? `HTTP ${res.status}`);
    await loadProjects();
    await renderHome();
    setStatusSticky(`Backup dipulihkan sebagai "${body.project}"`, 'ok');
  } catch (error) {
    setStatus(error.message, 'bad');
  }
});
document.addEventListener('click', (event) => {
  if (!event.target.closest('.home-menu-btn, .home-card .dropdown-menu')) closeHomeMenus();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeHomeMenus();
});

function showBootLoading() {
  if (document.getElementById('boot-overlay')) return;
  const overlay = document.createElement('div');
  overlay.id = 'boot-overlay';
  overlay.innerHTML = `
    <div class="boot-box">
      <div class="boot-spinner" aria-hidden="true"></div>
      <div class="boot-title">Menyiapkan WebTex…</div>
      <div class="boot-sub">Memuat compiler LaTeX dan template</div>
    </div>`;
  document.body.appendChild(overlay);
}
function hideBootLoading() {
  const overlay = document.getElementById('boot-overlay');
  if (!overlay) return;
  overlay.classList.add('leaving');
  setTimeout(() => overlay.remove(), 200);
}

const MOBILE_AGENT = /Android|iPhone|iPad|iPod|Mobile|Windows Phone|Opera Mini/i;
const MIN_DESKTOP_WIDTH = 800;
let appStarted = false;
let gateShown = false;

function deviceBlock() {
  const touchOnly = matchMedia('(hover: none) and (pointer: coarse)').matches;
  if (navigator.userAgentData?.mobile || MOBILE_AGENT.test(navigator.userAgent) || touchOnly) return 'device';
  if (innerWidth < MIN_DESKTOP_WIDTH) return 'small';
  return null;
}

const GATE_TEXT = {
  device: ['Buka di laptop atau PC', 'WebTex hanya bisa dipakai di laptop atau komputer. Silakan buka lagi dari perangkat tersebut.'],
  small: ['Layar terlalu kecil', 'WebTex butuh layar selebar laptop atau PC. Perbesar jendela browser, atau buka dari laptop atau komputer.'],
};

function applyDeviceGate() {
  const reason = deviceBlock();
  let notice = document.querySelector('.desktop-only');
  if (!reason) {
    notice?.remove();
    document.body.classList.remove('desktop-only-mode');
    if (gateShown && !appStarted) location.reload();
    return false;
  }
  if (!notice) {
    notice = document.createElement('div');
    notice.className = 'desktop-only';
    notice.innerHTML = '<div><img src="favicon.svg" width="56" height="56" alt=""><h1></h1><p></p></div>';
    document.body.appendChild(notice);
  }
  const [title, message] = GATE_TEXT[reason];
  notice.querySelector('h1').textContent = title;
  notice.querySelector('p').textContent = message;
  document.body.classList.add('desktop-only-mode');
  gateShown = true;
  return true;
}

window.addEventListener('resize', applyDeviceGate);
matchMedia('(hover: none) and (pointer: coarse)').addEventListener('change', applyDeviceGate);

(async () => {
  try {
    if (applyDeviceGate()) {
      document.getElementById('boot-overlay')?.remove();
      return;
    }
    appStarted = true;
    showBootLoading();
    setBootStatus('Memuat template…');
    await loadTemplates();
    setBootStatus('Memeriksa compiler LaTeX…');
    checkSystem();
    setBootStatus('Membuka project…');
    await loadProjects();
    if (!state.project) {
      setStatus('belum ada project — isi nama di sebelah template lalu klik "+ Project"', '');
      els.formNote.hidden = false;
      els.formNote.textContent = 'Belum ada project. Klik "+ Project" untuk membuat.';
      hideBootLoading();
      return;
    }
    setBootStatus('Menyiapkan Home\u2026');
    await showHome();
    hideBootLoading();
  } catch (error) {
    hideBootLoading();
    setStatus(error.message, 'bad');
  }
})();
