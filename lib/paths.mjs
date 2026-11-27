import path from 'node:path';

const SAFE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

export function assertSafeName(value, label) {
  if (typeof value !== 'string' || !SAFE.test(value) || value.includes('..')) {
    throw new Error(`${label} tidak valid: ${JSON.stringify(value)}`);
  }
  return value;
}

export function resolveInside(root, relative) {
  const normalised = String(relative).replaceAll('\\', '/');
  if (normalised.startsWith('/') || /^[A-Za-z]:/.test(normalised)) {
    throw new Error('path absolut tidak diizinkan');
  }
  const parts = normalised.split('/').filter(Boolean);
  if (parts.length === 0 || parts.some((p) => p === '..' || p.startsWith('.'))) {
    throw new Error(`path tidak diizinkan: ${relative}`);
  }
  const full = path.resolve(root, ...parts);
  const rootWithSep = path.resolve(root) + path.sep;
  if (full !== path.resolve(root) && !full.startsWith(rootWithSep)) {
    throw new Error(`path keluar dari project: ${relative}`);
  }
  return full;
}
