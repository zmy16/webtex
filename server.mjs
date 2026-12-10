import express from 'express';
import multer from 'multer';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkToolchain, compileProject, countPages, explainLatexError, firstErrorLine, pdfStamp, undefinedCitations } from './lib/compile.mjs';
import { AUTHOR_FIELDS, META_FIELDS } from './lib/metadata.mjs';
import { buildDocx } from './lib/docx.mjs';
import { Store } from './lib/projects.mjs';
import { listTemplates } from './lib/templates.mjs';
import { unzip } from './lib/unzip.mjs';
import { zip } from './lib/zip.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? '127.0.0.1';

const store = new Store(path.join(__dirname, 'projects'));
const app = express();

const ALLOWED_HOSTS = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`, `[::1]:${PORT}`, `${HOST}:${PORT}`]);
app.use((req, res, next) => (ALLOWED_HOSTS.has(req.get('host') ?? '') ? next() : res.status(403).type('text').send('Alamat tidak diizinkan.')));

const MOBILE_AGENT = /Android|iPhone|iPad|iPod|Mobile|Windows Phone|Opera Mini/i;
const DESKTOP_ONLY_PAGE = `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WebTex</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#1e1e1e;color:#fff;font-family:system-ui,sans-serif;text-align:center;padding:24px;box-sizing:border-box}main{max-width:340px}img{width:56px;height:56px}h1{font-size:20px;margin:16px 0 8px}p{color:#a0a0a0;line-height:1.5;margin:0}</style></head><body><main><img src="/favicon.svg" alt=""><h1>Buka di laptop atau PC</h1><p>WebTex hanya bisa dipakai di laptop atau komputer. Silakan buka lagi dari perangkat tersebut.</p></main></body></html>`;
app.use((req, res, next) => {
  if (req.path === '/favicon.svg' || !MOBILE_AGENT.test(req.get('user-agent') ?? '')) return next();
  res.status(403).type('html').send(DESKTOP_ONLY_PAGE);
});
app.use(express.json({ limit: '8mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.pdf', '.eps', '.gif', '.webp']);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const ext = path.extname(file.originalname).toLowerCase();
    callback(null, IMAGE_EXT.has(ext));
  },
});

const restoreUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 60 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => callback(null, path.extname(file.originalname).toLowerCase() === '.zip'),
});

const safeFileName = (original) => {
  const ext = path.extname(original).toLowerCase();
  const base = path
    .basename(original, path.extname(original))
    .normalize('NFKD')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${base || 'gambar'}${ext}`;
};

const existingProject = (name) => {
  const dir = store.projectDir(name);
  if (!existsSync(dir)) throw new Error(`project "${name}" tidak ditemukan`);
  return dir;
};

const fail = (res, error, status = 400) =>
  res.status(status).json({ ok: false, error: error instanceof Error ? error.message : String(error) });

app.get('/api/projects', async (_req, res) => {
  try {
    res.json({ ok: true, projects: await store.listProjects() });
  } catch (error) {
    fail(res, error, 500);
  }
});

app.get('/api/health', async (_req, res) => {
  res.json({ ok: true, ...(await checkToolchain()) });
});

app.get('/api/templates', (_req, res) => {
  res.json({ ok: true, templates: listTemplates(), fields: META_FIELDS, authorFields: AUTHOR_FIELDS });
});

app.get('/api/meta', async (req, res) => {
  try {
    const { exists, meta } = await store.readMeta(String(req.query.project ?? ''));
    res.json({ ok: true, exists, meta, fields: META_FIELDS, authorFields: AUTHOR_FIELDS });
  } catch (error) {
    fail(res, error, 404);
  }
});

app.put('/api/meta', async (req, res) => {
  try {
    const project = String(req.body?.project ?? '');
    existingProject(project);
    const meta = await store.writeMeta(project, req.body?.meta ?? {});
    res.json({ ok: true, meta });
  } catch (error) {
    fail(res, error);
  }
});

app.post('/api/projects', async (req, res) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    const template = req.body?.template ?? undefined;
    const result = await store.createProject(name, template);
    res.json({ ok: true, project: name, template: result.template, files: result.files });
  } catch (error) {
    fail(res, error);
  }
});

app.post('/api/projects/:name/rename', async (req, res) => {
  try {
    if (compileRuns.has(req.params.name)) throw new Error('Project sedang di-compile. Tunggu sebentar lalu coba lagi.');
    const to = String(req.body?.to ?? '').trim();
    await store.renameProject(String(req.params.name ?? ''), to);
    res.json({ ok: true, project: to });
  } catch (error) {
    fail(res, error);
  }
});

app.post('/api/projects/:name/duplicate', async (req, res) => {
  try {
    res.json({ ok: true, project: await store.duplicateProject(String(req.params.name ?? '')) });
  } catch (error) {
    fail(res, error);
  }
});

app.post('/api/restore', restoreUpload.single('file'), async (req, res) => {
  try {
    if (!req.file) throw new Error('Pilih file backup berformat .zip.');
    res.json({ ok: true, project: await store.restoreProject(unzip(req.file.buffer)) });
  } catch (error) {
    fail(res, error);
  }
});

app.delete('/api/projects/:name', async (req, res) => {
  try {
    await store.deleteProject(String(req.params.name ?? ''));
    res.json({ ok: true, deleted: req.params.name });
  } catch (error) {
    fail(res, error);
  }
});

const compileRuns = new Map();

async function withCompileLock(project, job) {
  const previous = compileRuns.get(project);
  if (previous) await previous.catch(() => {});
  const run = job();
  compileRuns.set(project, run);
  try {
    return await run;
  } finally {
    if (compileRuns.get(project) === run) compileRuns.delete(project);
  }
}

app.post('/api/compile', async (req, res) => {
  try {
    const project = String(req.body?.project ?? '');
    const dir = existingProject(project);
    const main = String(req.body?.main ?? 'main.tex');
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.tex$/.test(main)) throw new Error('nama file utama tidak valid');
    await store.syncMeta(project);

    const payload = await withCompileLock(project, async () => {
      const result = await compileProject(dir, main);
      return {
        ok: result.ok,
        durationMs: result.durationMs,
        error:
          result.ok
            ? null
            : result.missingEngine
              ? 'latexmk/pdflatex tidak ditemukan di PATH. Install TeX Live / TinyTeX lalu restart server.'
              : result.timedOut
                ? `Compile melebihi ${Math.round(result.durationMs / 1000)}s dan dihentikan.`
                : explainLatexError(firstErrorLine(result.logTail)) ?? 'Compile gagal, lihat log.',
        log: result.log.slice(-20000),
        pdfStamp: result.ok ? await pdfStamp(dir) : null,
        pages: result.ok ? await countPages(dir) : null,
        missingCitations: result.ok ? await undefinedCitations(dir) : [],
      };
    });

    res.json(payload);
  } catch (error) {
    fail(res, error, 500);
  }
});

app.get('/api/pdf-status', async (req, res) => {
  try {
    const dir = store.projectDir(String(req.query.project ?? ''));
    const pdf = path.join(dir, 'out', 'main.pdf');
    const exists = existsSync(pdf);
    res.json({ ok: true, exists, pages: exists ? await countPages(dir) : null, pdfStamp: await pdfStamp(dir) });
  } catch {
    res.json({ ok: true, exists: false });
  }
});

const attachmentName = (project, extension) =>
  `attachment; filename="${String(project || 'artikel').replace(/[^A-Za-z0-9_-]+/g, '-') || 'artikel'}.${extension}"`;

app.get('/pdf', async (req, res) => {
  try {
    const dir = store.projectDir(String(req.query.project ?? ''));
    const pdf = path.join(dir, 'out', 'main.pdf');
    if (!existsSync(pdf)) return res.status(404).send('Belum ada PDF. Klik Compile dulu.');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Cache-Control', 'no-store');
    if (req.query.download) res.setHeader('Content-Disposition', attachmentName(req.query.project, 'pdf'));
    createReadStream(pdf).pipe(res);
  } catch (error) {
    fail(res, error, 404);
  }
});

app.get('/api/docx', async (req, res) => {
  try {
    const project = String(req.query.project ?? '');
    const dir = existingProject(project);
    const { exists, meta } = await store.readMeta(project);
    if (!exists) throw new Error('project ini belum memakai formulir (meta.json tidak ada)');
    await store.syncMeta(project);
    const buffer = await buildDocx(meta, dir);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', attachmentName(project, 'docx'));
    res.setHeader('Cache-Control', 'no-store');
    res.send(buffer);
  } catch (error) {
    fail(res, error);
  }
});

app.get('/api/backup', async (req, res) => {
  try {
    const project = String(req.query.project ?? '');
    const dir = store.projectDir(project);
    if (!existsSync(dir)) throw new Error('project tidak ditemukan');
    const entries = [];
    const walk = async (current, prefix) => {
      for (const entry of await readdir(current, { withFileTypes: true })) {
        if (!prefix && entry.name === 'out') continue;
        const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.isDirectory()) await walk(path.join(current, entry.name), relative);
        else entries.push({ name: `${project}/${relative}`, data: await readFile(path.join(current, entry.name)) });
      }
    };
    await walk(dir, '');
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', attachmentName(`${project}-backup`, 'zip'));
    res.setHeader('Cache-Control', 'no-store');
    res.send(zip(entries));
  } catch (error) {
    fail(res, error);
  }
});

app.get('/api/asset', async (req, res) => {
  try {
    const dir = store.projectDir(String(req.query.project ?? ''));
    const rel = String(req.query.path ?? '');
    const full = path.resolve(dir, rel);
    if (!full.startsWith(path.resolve(dir) + path.sep)) throw new Error('path tidak diizinkan');
    if (!existsSync(full)) return res.sendStatus(404);
    res.sendFile(full);
  } catch {
    res.sendStatus(404);
  }
});

app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) throw new Error('file gambar tidak diterima (hanya png/jpg/jpeg/gif/webp/eps/pdf, maks 20 MB)');
    const dir = store.projectDir(String(req.body?.project ?? ''));
    const imagesDir = path.join(dir, 'images');
    await mkdir(imagesDir, { recursive: true });
    let name = safeFileName(req.file.originalname);
    const { name: stem, ext } = path.parse(name);
    for (let copy = 2; existsSync(path.join(imagesDir, name)); copy += 1) name = `${stem}-${copy}${ext}`;
    await writeFile(path.join(imagesDir, name), req.file.buffer);
    res.json({ ok: true, path: `images/${name}`, bytes: req.file.size });
  } catch (error) {
    fail(res, error);
  }
});

app.use((error, _req, res, _next) => fail(res, error, error.status ?? 500));

const server = app.listen(PORT, HOST, () => {
  console.log(`WebTex siap di http://${HOST}:${PORT}`);
  console.log(`project disimpan di ${store.root}`);
});

server.on('error', (error) => {
  if (error.code !== 'EADDRINUSE') throw error;
  console.error(`Port ${PORT} sudah dipakai. Kemungkinan WebTex sudah berjalan: buka http://${HOST}:${PORT} di browser.`);
  process.exit(1);
});
