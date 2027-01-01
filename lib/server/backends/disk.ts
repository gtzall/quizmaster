import { createHash } from 'node:crypto';
import { mkdirSync, promises as fs, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Backend } from './types';

/**
 * JSON files under .data/, or under QM_DATA_DIR on a server with its own disk. Only for one
 * process at a time: each read and write is done in one go, so no other request gets in between.
 */

const dataDir = () =>
  process.env.QM_DATA_DIR ?? path.join(/* turbopackIgnore: true */ process.cwd(), '.data');
const localPath = (key: string) => path.join(dataDir(), ...key.split('/'));

/** Two writes never seal to the same text, so the text itself tells the versions apart. */
const tagOf = (sealed: string) => createHash('sha256').update(sealed).digest('hex');
function open(key: string): string | null {
  try {
    return readFileSync(localPath(key), 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw e;
  }
}

export const read: Backend['read'] = async key => {
  const sealed = open(key);
  return sealed === null ? null : { sealed, tag: tagOf(sealed) };
};

export const write: Backend['write'] = async (key, sealed, opts = {}) => {
  const file = localPath(key);
  if (opts.ifMatch) {
    const now = open(key);
    if (now === null || tagOf(now) !== opts.ifMatch) return false;
  }
  mkdirSync(path.dirname(file), { recursive: true });
  try {
    writeFileSync(file, sealed, { flag: opts.createOnly ? 'wx' : 'w' });
    return true;
  } catch (e) {
    if (opts.createOnly && (e as NodeJS.ErrnoException).code === 'EEXIST') return false;
    throw e;
  }
};

export const list: Backend['list'] = async prefix => {
  const out: string[] = [];
  async function walk(dir: string, rel: string) {
    let entries: import('node:fs').Dirent[];
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) await walk(path.join(dir, e.name), r);
      else if (e.name.endsWith('.json') && r.startsWith(prefix)) out.push(r);
    }
  }
  await walk(dataDir(), '');
  return out;
};

export const del: Backend['del'] = async key => rmSync(localPath(key), { force: true });
