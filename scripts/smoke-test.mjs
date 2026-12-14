import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzip } from '../lib/unzip.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = process.env.SMOKE_PORT ?? '3055';
const base = `http://127.0.0.1:${port}`;
const project = 'ci-smoke';

const server = spawn(process.execPath, ['server.mjs'], { cwd: root, env: { ...process.env, PORT: port }, stdio: 'inherit' });
const failures = [];

const check = (name, condition, detail = '') => {
  console.log(`${condition ? 'OK  ' : 'GAGAL'} ${name}${detail ? ` (${detail})` : ''}`);
  if (!condition) failures.push(name);
};
const json = (url, options) => fetch(base + url, options).then((response) => response.json());
const post = (url, body) => json(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const put = (url, body) => json(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

async function waitForServer() {
  for (let i = 0; i < 60; i += 1) {
    try {
      return await json('/api/health');
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  throw new Error('server tidak menyala');
}

try {
  const health = await waitForServer();
  check('server menyala', health.ok === true);
  check('latexmk atau pdflatex ada', Boolean(health.engine), String(health.engine));
  check('IEEEtran terinstall', health.ieeetran === true);

  const created = await post('/api/projects', { name: project });
  check('buat project', created.ok === true);

  const compiled = await post('/api/compile', { project, main: 'main.tex' });
  check('compile PDF', compiled.ok === true, compiled.error ?? `${compiled.pages} halaman`);
  check('jumlah halaman terbaca', Number(compiled.pages) >= 1);

  const pdf = Buffer.from(await (await fetch(`${base}/pdf?project=${project}`)).arrayBuffer());
  check('file PDF valid', pdf.subarray(0, 4).toString() === '%PDF' && pdf.length > 5000, `${pdf.length} byte`);

  const docx = Buffer.from(await (await fetch(`${base}/api/docx?project=${project}`)).arrayBuffer());
  check('file Word valid', docx.subarray(0, 2).toString() === 'PK' && docx.length > 5000, `${docx.length} byte`);

  const { meta } = await json(`/api/meta?project=${project}`);
  meta.sections.push({ title: 'Author Contributions', body: 'A.L.: Conceptualization & Writing.\n\nB.K.: Validation 100% & Review.', unnumbered: true });
  const saved = await put('/api/meta', { project, meta });
  check('simpan bab tanpa nomor', saved.ok === true && saved.meta.sections.at(-1)?.unnumbered === true);
  const customCompiled = await post('/api/compile', { project, main: 'main.tex' });
  check('compile bab tanpa nomor', customCompiled.ok === true, customCompiled.error ?? `${customCompiled.pages} halaman`);
  const sectionsTex = await readFile(path.join(root, 'projects', project, 'sections.tex'), 'utf8');
  check('sections.tex memuat section* Author Contributions', sectionsTex.includes('\\section*{Author Contributions}'));
  const customDocx = Buffer.from(await (await fetch(`${base}/api/docx?project=${project}`)).arrayBuffer());
  const docXml = unzip(customDocx).find((entry) => entry.name === 'word/document.xml')?.data.toString('utf8') ?? '';
  const contribPos = docXml.indexOf('>Author Contributions<');
  const refPos = docXml.indexOf('>References<');
  check('Word memuat Author Contributions tanpa nomor sebelum References', contribPos > 0 && refPos > contribPos);

  const { templates } = await json('/api/templates');
  for (const template of templates) {
    const name = `ci-${template.id}`;
    await post('/api/projects', { name, template: template.id });
    const result = await post('/api/compile', { project: name, main: 'main.tex' });
    check(`template ${template.label} compile`, result.ok === true, result.error ?? `${result.pages} halaman`);
    const word = Buffer.from(await (await fetch(`${base}/api/docx?project=${name}`)).arrayBuffer());
    check(`template ${template.label} Word`, word.subarray(0, 2).toString() === 'PK', `${word.length} byte`);
    await fetch(`${base}/api/projects/${name}`, { method: 'DELETE' }).catch(() => {});
  }

  const backup = Buffer.from(await (await fetch(`${base}/api/backup?project=${project}`)).arrayBuffer());
  check('backup zip valid', backup.subarray(0, 2).toString() === 'PK' && backup.length > 500, `${backup.length} byte`);

  const duplicated = await post(`/api/projects/${project}/duplicate`, {});
  check('duplikat project', duplicated.ok === true, duplicated.project);
  const renamed = await post(`/api/projects/${duplicated.project}/rename`, { to: 'ci-ganti-nama' });
  check('ganti nama project', renamed.ok === true);
  const restoreForm = new FormData();
  restoreForm.append('file', new Blob([backup]), 'backup.zip');
  const restored = await (await fetch(`${base}/api/restore`, { method: 'POST', body: restoreForm })).json();
  check('restore backup', restored.ok === true, restored.project);
  for (const name of ['ci-ganti-nama', restored.project]) await fetch(`${base}/api/projects/${name}`, { method: 'DELETE' }).catch(() => {});


  const desktop = await fetch(`${base}/`, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0) Chrome/130' } });
  const phone = await fetch(`${base}/`, { headers: { 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Mobile/15E148' } });
  check('desktop boleh membuka', desktop.status === 200);
  check('HP ditolak', phone.status === 403);
} catch (error) {
  failures.push(error.message);
  console.error(error);
} finally {
  await fetch(`${base}/api/projects/${project}`, { method: 'DELETE' }).catch(() => {});
  server.kill();
}

if (failures.length) {
  console.error(`\n${failures.length} pemeriksaan gagal: ${failures.join(', ')}`);
  process.exit(1);
}
console.log('\nSemua pemeriksaan lolos.');
