import { promises as fs } from 'node:fs';
import path from 'node:path';
import {
  del as blobDel,
  get as blobGet,
  list as blobList,
  put as blobPut,
} from '@vercel/blob';
import { decrypt, encrypt } from './crypto';

/**
 * Tiny key/value store on a private Vercel Blob store. Every record is
 * AES-256-GCM encrypted before upload. Without BLOB_READ_WRITE_TOKEN it falls
 * back to JSON files under .data/ (local dev and tests).
 */

const KEY_RE = /^[a-z0-9][a-z0-9_-]*(\/[a-z0-9_-]+)*\.json$/i;

export function assertKey(key: string): void {
  if (!KEY_RE.test(key) || key.length > 300)
    throw new Error(`invalid store key: ${key}`);
}

const blobEnabled = () => !!process.env.BLOB_READ_WRITE_TOKEN;
const dataDir = () =>
  process.env.QM_DATA_DIR ?? path.join(/* turbopackIgnore: true */ process.cwd(), '.data');
const localPath = (key: string) => path.join(dataDir(), ...key.split('/'));

export async function getJSON<T>(key: string): Promise<T | null> {
  assertKey(key);
  let sealed: string;
  if (blobEnabled()) {
    const res = await blobGet(key, { access: 'private', useCache: false });
    if (!res || res.statusCode !== 200) return null;
    sealed = await new Response(res.stream).text();
  } else {
    try {
      sealed = await fs.readFile(localPath(key), 'utf8');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw e;
    }
  }
  return JSON.parse(decrypt(sealed)) as T;
}

/**
 * Writes a record. With `createOnly` it refuses to overwrite and returns false
 * when the key already exists (used for unique emails and the single admin).
 */
export async function putJSON(
  key: string,
  value: unknown,
  opts: { createOnly?: boolean } = {}
): Promise<boolean> {
  assertKey(key);
  const sealed = encrypt(JSON.stringify(value));
  if (blobEnabled()) {
    try {
      await blobPut(key, sealed, {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: !opts.createOnly,
        contentType: 'application/octet-stream',
        cacheControlMaxAge: 60,
      });
      return true;
    } catch (e) {
      if (opts.createOnly && e instanceof Error && /exist/i.test(e.message))
        return false;
      throw e;
    }
  }
  const file = localPath(key);
  await fs.mkdir(path.dirname(file), { recursive: true });
  try {
    await fs.writeFile(file, sealed, { flag: opts.createOnly ? 'wx' : 'w' });
    return true;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'EEXIST') return false;
    throw e;
  }
}

/** Keys under a prefix such as "owners/abc/". */
export async function list(prefix: string): Promise<string[]> {
  if (!/^[a-z0-9_/-]*$/i.test(prefix) || prefix.includes('..'))
    throw new Error('invalid prefix');
  if (blobEnabled()) {
    const keys: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await blobList({ prefix, cursor, limit: 1000 });
      keys.push(...page.blobs.map(b => b.pathname));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return keys;
  }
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
      else if (r.startsWith(prefix)) out.push(r);
    }
  }
  await walk(dataDir(), '');
  return out;
}

export async function del(key: string): Promise<void> {
  assertKey(key);
  if (blobEnabled()) {
    await blobDel(key);
    return;
  }
  await fs.rm(localPath(key), { force: true });
}
