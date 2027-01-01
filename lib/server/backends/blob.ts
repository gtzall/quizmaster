import { BlobPreconditionFailedError, del as blobDel, get, list as blobList, put } from '@vercel/blob';
import type { Backend } from './types';

/**
 * A private Vercel Blob store. Each write counts against a small monthly quota, and so does
 * each `list`; a `ttlDays` adds one more per started 60 days.
 */

export const read: Backend['read'] = async key => {
  // Above about 1 KB the store compresses the answer and its ETag no longer matches in `ifMatch`, so every update failed (seen on the test site).
  const res = await get(key, { access: 'private', useCache: false, headers: { 'accept-encoding': 'identity' } });
  if (!res || res.statusCode !== 200) return null;
  return { sealed: await new Response(res.stream).text(), tag: res.blob.etag.replace(/^W\//, '') };
};

export const write: Backend['write'] = async (key, sealed, opts = {}) => {
  try {
    await put(key, sealed, {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: !opts.createOnly,
      contentType: 'application/octet-stream',
      cacheControlMaxAge: 60,
      ...(opts.ifMatch ? { ifMatch: opts.ifMatch } : {}),
      ...(opts.ttlDays ? { ttlDays: opts.ttlDays } : {}),
    });
    return true;
  } catch (e) {
    if (opts.ifMatch && e instanceof BlobPreconditionFailedError) return false;
    if (opts.createOnly && e instanceof Error && /exist/i.test(e.message)) return false;
    throw e;
  }
};

/** With when each one was written, for the script that copies them to Postgres. */
export async function listAll(prefix = ''): Promise<{ key: string; written: Date }[]> {
  const found: { key: string; written: Date }[] = [];
  let cursor: string | undefined;
  do {
    const page = await blobList({ prefix, cursor, limit: 1000 });
    found.push(...page.blobs.map(b => ({ key: b.pathname, written: new Date(b.uploadedAt) })));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return found;
}

export const list: Backend['list'] = async prefix => (await listAll(prefix)).map(b => b.key);

export const del: Backend['del'] = async key => {
  await blobDel(key);
};
