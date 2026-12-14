import { existsSync } from 'node:fs';
import { copyFile, cp, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_META, normaliseMeta, renderBibTex, renderMetaTex, renderSectionsTex } from './metadata.mjs';
import { assertSafeName, resolveInside } from './paths.mjs';
import { DEFAULT_TEMPLATE_ID, getTemplate } from './templates.mjs';

const TEXT_EXT = new Set(['.tex', '.bib', '.cls', '.sty', '.txt', '.md', '.tikz']);
const SKIP_DIRS = new Set(['out', '.git', 'node_modules']);
const SKIP_FILES = new Set(['meta.tex', 'sections.tex', 'bib.tex']);
const ASSETS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'assets');

export const MAIN_FILE = 'main.tex';

async function writeIfChanged(file, content) {
  try {
    if ((await readFile(file, 'utf8')) === content) return;
  } catch {
  }
  await writeFile(file, content, 'utf8');
}

export class Store {
  constructor(root) {
    this.root = path.resolve(root);
  }

  projectDir(name) {
    return path.join(this.root, assertSafeName(name, 'nama project'));
  }

  async ensureProject(name) {
    const dir = this.projectDir(name);
    await mkdir(dir, { recursive: true });
    return dir;
  }

  async createProject(name, templateId = DEFAULT_TEMPLATE_ID) {
    const template = getTemplate(templateId ?? DEFAULT_TEMPLATE_ID);
    if (existsSync(this.projectDir(name))) throw new Error(`Project "${name}" sudah ada. Pakai nama lain.`);
    await this.ensureProject(name);
    const dir = this.projectDir(name);
    const existing = new Set(await this.listFiles(name));
    const created = [];
    for (const [relative, content] of Object.entries(template.files)) {
      if (existing.has(relative)) continue;
      if (content && typeof content === 'object' && content.asset) {
        const target = path.join(dir, ...relative.split('/'));
        await mkdir(path.dirname(target), { recursive: true });
        await copyFile(path.join(ASSETS_DIR, content.asset), target);
      } else {
        await this.writeFile(name, relative, content);
      }
      created.push(relative);
    }
    const metaPath = path.join(dir, 'meta.json');
    if (!existsSync(metaPath)) {
      await this.writeMeta(name, { ...(template.defaultMeta ?? DEFAULT_META), template: template.id });
      created.push('meta.json');
    }
    return { template: template.id, created, files: await this.listFiles(name) };
  }


  async renameProject(from, to) {
    const source = this.projectDir(from);
    const target = this.projectDir(to);
    if (!existsSync(source)) throw new Error(`project "${from}" tidak ditemukan`);
    if (from.toLowerCase() !== to.toLowerCase() && existsSync(target)) throw new Error(`Project "${to}" sudah ada. Pakai nama lain.`);
    try {
      await rename(source, target);
    } catch (error) {
      if (['EBUSY', 'EPERM', 'EACCES'].includes(error.code)) throw new Error('Project sedang dipakai program lain. Tunggu sebentar lalu coba lagi.');
      throw error;
    }
    return to;
  }

  async duplicateProject(from) {
    const source = this.projectDir(from);
    if (!existsSync(source)) throw new Error(`project "${from}" tidak ditemukan`);
    const base = from.slice(0, 54);
    let name = `${base}-copy`;
    for (let copy = 2; existsSync(this.projectDir(name)); copy += 1) name = `${base}-copy-${copy}`;
    await cp(source, this.projectDir(name), { recursive: true, filter: (item) => !(path.dirname(item) === source && path.basename(item) === 'out') });
    return name;
  }

  async restoreProject(entries) {
    const roots = new Set(entries.map((entry) => entry.name.split('/')[0]));
    if (roots.size !== 1) throw new Error('Isi backup tidak dikenali. Backup harus berisi satu folder project.');
    const original = [...roots][0];
    const files = entries
      .map((entry) => ({ relative: entry.name.slice(original.length + 1), data: entry.data }))
      .filter((entry) => entry.relative && !entry.relative.startsWith('out/'));
    if (!files.some((entry) => entry.relative === 'meta.json' || entry.relative === 'main.tex')) {
      throw new Error('Isi backup tidak dikenali. File meta.json atau main.tex tidak ada.');
    }
    const clean = original.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^[^A-Za-z0-9]+/, '').slice(0, 54) || 'project';
    let name = clean;
    for (let copy = 1; existsSync(this.projectDir(name)); copy += 1) name = copy === 1 ? `${clean}-restored` : `${clean}-restored-${copy}`;
    const dir = this.projectDir(name);
    try {
      for (const file of files) {
        const full = resolveInside(dir, file.relative);
        await mkdir(path.dirname(full), { recursive: true });
        await writeFile(full, file.data);
      }
      await this.syncMeta(name);
    } catch (error) {
      await rm(dir, { recursive: true, force: true });
      throw error;
    }
    return name;
  }

  async deleteProject(name) {
    const dir = this.projectDir(name);
    await rm(dir, { recursive: true, force: true });
    return dir;
  }

  async readMeta(name) {
    const metaPath = path.join(this.projectDir(name), 'meta.json');
    if (!existsSync(metaPath)) return { exists: false, meta: null };
    const parsed = JSON.parse(await readFile(metaPath, 'utf8'));
    return { exists: true, meta: normaliseMeta(parsed) };
  }

  async writeMeta(name, meta) {
    const dir = await this.ensureProject(name);
    const normalised = normaliseMeta(meta ?? DEFAULT_META);
    await writeFile(path.join(dir, 'meta.json'), `${JSON.stringify(normalised, null, 2)}\n`, 'utf8');
    await this.writeGenerated(name, normalised);
    return normalised;
  }

  async writeGenerated(name, meta) {
    const dir = await this.ensureProject(name);
    await Promise.all([
      writeIfChanged(path.join(dir, 'meta.tex'), renderMetaTex(meta)),
      writeIfChanged(path.join(dir, 'sections.tex'), renderSectionsTex(meta)),
      writeIfChanged(path.join(dir, 'bib.tex'), renderBibTex(meta)),
    ]);
  }

  async syncMeta(name) {
    const { exists, meta } = await this.readMeta(name);
    if (!exists) return null;
    await this.writeGenerated(name, meta);
    return meta;
  }

  async listProjects() {
    await mkdir(this.root, { recursive: true });
    const entries = (await readdir(this.root, { withFileTypes: true })).filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'));
    const projects = await Promise.all(
      entries.map(async (entry) => {
        const dir = path.join(this.root, entry.name);
        let updated = (await stat(dir)).mtime;
        let title = '';
        let template = '';
        try {
          const metaFile = path.join(dir, 'meta.json');
          const [metaStat, raw] = await Promise.all([stat(metaFile), readFile(metaFile, 'utf8')]);
          updated = metaStat.mtime;
          const meta = JSON.parse(raw);
          title = typeof meta.title === 'string' ? meta.title : '';
          template = typeof meta.template === 'string' ? meta.template : '';
        } catch {
        }
        return { name: entry.name, updatedAt: updated.toISOString(), title, template, hasPdf: existsSync(path.join(dir, 'out', 'main.pdf')) };
      }),
    );
    return projects.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async listFiles(name) {
    const dir = this.projectDir(name);
    const found = [];
    const walk = async (current, prefix) => {
      let entries;
      try {
        entries = await readdir(current, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries) {
        if (entry.name.startsWith('.')) continue;
        const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
          if (SKIP_DIRS.has(entry.name)) continue;
          await walk(path.join(current, entry.name), rel);
        } else if (SKIP_FILES.has(entry.name)) {
          continue;
        } else if (TEXT_EXT.has(path.extname(entry.name).toLowerCase())) {
          found.push(rel);
        }
      }
    };
    await walk(dir, '');
    return found.sort((a, b) => (a === MAIN_FILE ? -1 : b === MAIN_FILE ? 1 : a.localeCompare(b)));
  }

  async writeFile(name, relPath, content) {
    const dir = await this.ensureProject(name);
    const full = resolveInside(dir, relPath);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, content, 'utf8');
    return full;
  }
}

