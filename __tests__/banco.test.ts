/**
 * The branch of the store that talks to Vercel Blob. The stand-in below does what the real one was seen doing:
 * a record above about 1 KB comes compressed, with a weak ETag that a conditional write never matches.
 */
const guardado = new Map<string, { corpo: string; etag: string }>();
let n = 0;
jest.mock('@vercel/blob', () => {
  class Precondition extends Error {}
  return {
  BlobPreconditionFailedError: Precondition,
  get: async (key: string, o: { headers?: Record<string, string> }) => {
    const b = guardado.get(key);
    if (!b) return null;
    const inteiro = o.headers?.['accept-encoding'] === 'identity' || b.corpo.length < 1024;
    return { statusCode: 200, stream: new Blob([b.corpo]).stream(), blob: { etag: inteiro ? b.etag : `W/${b.etag}` } };
  },
  put: async (key: string, corpo: string, o: { ifMatch?: string; allowOverwrite?: boolean }) => {
    const b = guardado.get(key);
    if (b && o.allowOverwrite === false) throw new Error('This blob already exists');
    if (o.ifMatch && o.ifMatch !== b?.etag) throw new Precondition();
    guardado.set(key, { corpo, etag: `"${++n}"` });
  },
  };
});

import { getJSON, updateJSON } from '@/lib/server/store';

type Lista = { itens: string[] };
const junta = (x: string) => updateJSON<Lista>('teste/a.json', v => ({ itens: [...(v?.itens ?? []), x] }));

beforeAll(() => { process.env.BLOB_READ_WRITE_TOKEN = 'token-only-for-this-test'; });
afterAll(() => { delete process.env.BLOB_READ_WRITE_TOKEN; });
beforeEach(() => guardado.clear());

test('a record goes on being updated after it grows', async () => {
  for (let i = 0; i < 12; i++) await junta(String(i).padEnd(300, 'x'));
  expect((await getJSON<Lista>('teste/a.json'))?.itens).toHaveLength(12);
});

test('a change made by another server in between is kept', async () => {
  await junta('a');
  let outra = false;
  await updateJSON<Lista>('teste/a.json', v => {
    if (!outra) {
      outra = true;
      const b = guardado.get('teste/a.json')!;
      guardado.set('teste/a.json', { ...b, etag: '"outra"' });
    }
    return { itens: [...v!.itens, 'b'] };
  });
  expect((await getJSON<Lista>('teste/a.json'))?.itens).toEqual(['a', 'b']);
});
