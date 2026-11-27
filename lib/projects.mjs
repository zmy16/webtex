import { existsSync } from 'node:fs';
import { copyFile, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_META, normaliseMeta, renderBibTex, renderMetaTex, renderSectionsTex } from './metadata.mjs';
import { IEEE_CONFERENCE_BIBITEMS } from './ieee-conference-content.mjs';
import { assertSafeName, resolveInside } from './paths.mjs';
import { DEFAULT_TEMPLATE_ID, getTemplate } from './templates.mjs';

const TEXT_EXT = new Set(['.tex', '.bib', '.cls', '.sty', '.txt', '.md', '.tikz']);
const SKIP_DIRS = new Set(['out', '.git', 'node_modules']);
const SKIP_FILES = new Set(['meta.tex', 'sections.tex', 'bib.tex']);
const ASSETS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'assets');

export const MAIN_FILE = 'main.tex';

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


  async #usesInlineBib(dir, meta) {
    if (meta.template === 'ieee-conference') return true;
    if (meta.template) return false;
    try {
      const main = await readFile(path.join(dir, 'main.tex'), 'utf8');
      return /\documentclass\s*\[\s*conference\s*\]/.test(main);
    } catch {
      return false;
    }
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
    const metaTex = renderMetaTex(meta);
    const sectionsTex = renderSectionsTex(meta);
    await writeFile(path.join(dir, 'meta.tex'), metaTex, 'utf8');
    await writeFile(path.join(dir, 'sections.tex'), sectionsTex, 'utf8');
    await writeFile(
      path.join(dir, 'bib.tex'),
      renderBibTex(await this.#collectTexSources(dir, metaTex, sectionsTex), {
        inlineBib: (await this.#usesInlineBib(dir, meta)) ? IEEE_CONFERENCE_BIBITEMS : undefined,
      }),
      'utf8',
    );
  }

  async #collectTexSources(dir, ...generated) {
    const parts = [...generated];
    for (const relative of ['main.tex']) {
      try {
        parts.push(await readFile(path.join(dir, relative), 'utf8'));
      } catch {
      }
    }
    return parts.join('\n');
  }

  async syncMeta(name) {
    const { exists, meta } = await this.readMeta(name);
    if (!exists) return null;
    await this.writeGenerated(name, meta);
    return meta;
  }

  async listProjects() {
    await mkdir(this.root, { recursive: true });
    const entries = await readdir(this.root, { withFileTypes: true });
    const projects = [];
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
      const dir = path.join(this.root, entry.name);
      const info = await stat(dir);
      projects.push({ name: entry.name, updatedAt: info.mtime.toISOString() });
    }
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

