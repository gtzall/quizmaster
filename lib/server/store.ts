import * as blob from './backends/blob';
import * as disk from './backends/disk';
import * as pg from './backends/postgres';
import type { Backend, WriteOptions } from './backends/types';
import { decrypt, encrypt } from './crypto';

/**
 * Tiny key/value store. Every record is AES-256-GCM encrypted before it leaves here. It goes to
 * Postgres with DATABASE_URL, to a private Vercel Blob store with BLOB_READ_WRITE_TOKEN, and
 * without either to JSON files under .data/ (local dev and tests).
 */

const KEY_RE = /^[a-z0-9][a-z0-9_-]*(\/[a-z0-9_-]+)*\.json$/i;

export function assertKey(key: string): void {
  if (!KEY_RE.test(key) || key.length > 300)
    throw new Error(`invalid store key: ${key}`);
}

const backend = (): Backend => (process.env.DATABASE_URL?.trim() ? pg : process.env.BLOB_READ_WRITE_TOKEN ? blob : disk);

async function read(key: string): Promise<{ text: string; tag: string } | null> {
  assertKey(key);
  const found = await backend().read(key);
  return found && { text: decrypt(found.sealed), tag: found.tag };
}

export async function getJSON<T>(key: string): Promise<T | null> {
  const found = await read(key);
  return found && (JSON.parse(found.text) as T);
}

const queues = new Map<string, Promise<unknown>>();

/**
 * Read, change and write one record without losing a concurrent change. Calls in
 * this process wait in line per key; other instances are caught by the version, and
 * then `change` runs again on the fresh record. Returning null writes nothing, and
 * neither does returning what was already there.
 */
export async function updateJSON<T>(key: string, change: (current: T | null) => T | null, opts: { ttlDays?: number } = {}): Promise<T | null> {
  const run = async () => {
    for (let attempt = 0; attempt < 12; attempt++) {
      const found = await read(key);
      const next = change(found && (JSON.parse(found.text) as T));
      if (next === null) return null;
      // With a time to live, writing again is also what makes it last longer.
      if (!opts.ttlDays && found?.text === JSON.stringify(next)) return next;
      if (await putJSON(key, next, { ...opts, ...(found ? { ifMatch: found.tag } : { createOnly: true }) })) return next;
      await new Promise(r => setTimeout(r, Math.min(1500, 40 * 2 ** attempt) * Math.random()));
    }
    throw new Error(`too many concurrent writes on ${key}`);
  };
  const turn = (queues.get(key) ?? Promise.resolve()).then(run, run);
  queues.set(key, turn);
  try {
    return await turn;
  } finally {
    if (queues.get(key) === turn) queues.delete(key);
  }
}

/**
 * Writes a record. With `createOnly` it refuses to overwrite and returns false
 * when the key already exists (used for unique emails and the single admin). With
 * `ifMatch` it returns false when the record is not the one that was read.
 */
export async function putJSON(key: string, value: unknown, opts: WriteOptions = {}): Promise<boolean> {
  assertKey(key);
  return backend().write(key, encrypt(JSON.stringify(value)), opts);
}

/** Keys under a prefix such as "owners/abc/". */
export async function list(prefix: string): Promise<string[]> {
  if (!/^[a-z0-9_/-]*$/i.test(prefix) || prefix.includes('..'))
    throw new Error('invalid prefix');
  return backend().list(prefix);
}

export async function del(key: string): Promise<void> {
  assertKey(key);
  await backend().del(key);
}
