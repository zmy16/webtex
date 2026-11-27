import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { zip } from '../lib/zip.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
const name = `webtex-${version}`;
const outDir = path.resolve(process.argv[2] ?? path.join(root, 'dist'));

const FILES = ['server.mjs', 'package.json', 'package-lock.json', 'start.bat', 'setup.bat', 'start.sh', 'setup.sh', 'start.command', 'webtex-env.sh', 'PANDUAN.md'];
const FOLDERS = ['lib', 'public', 'node_modules'];
const SKIPPED = (file) => /\.bak$/.test(file) || file.endsWith('mockup-figma.html') || file.includes(`${path.sep}.bin${path.sep}`);
const EXECUTABLE = /\.(sh|command)$/;

const entries = [];
const add = (relative) => {
  const full = path.join(root, relative);
  entries.push({
    name: `${name}/${relative.split(path.sep).join('/')}`,
    data: readFileSync(full),
    mode: EXECUTABLE.test(relative) ? 0o100755 : 0o100644,
  });
};
const walk = (relative) => {
  for (const item of readdirSync(path.join(root, relative))) {
    const child = path.join(relative, item);
    if (SKIPPED(child)) continue;
    if (statSync(path.join(root, child)).isDirectory()) walk(child);
    else add(child);
  }
};

FILES.forEach(add);
FOLDERS.forEach(walk);

mkdirSync(outDir, { recursive: true });
const target = path.join(outDir, `${name}.zip`);
writeFileSync(target, zip(entries));
console.log(`Paket siap: ${target} (${(statSync(target).size / 1048576).toFixed(1)} MB, ${entries.length} berkas)`);
