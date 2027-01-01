/** @jest-environment node */
/**
 * What the rest of the site counts on from the place records are kept, asked of the local files and
 * of Postgres. Postgres only runs with QM_TEST_DATABASE_URL, an empty database with "teste" in its name.
 */
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import postgres from 'postgres';

const PG = process.env.QM_TEST_DATABASE_URL ?? '';
if (PG && !new URL(PG).pathname.includes('teste')) throw new Error('QM_TEST_DATABASE_URL: the name of the database must have "teste" in it, because it is emptied');
const SECRET = 'segredo-proprio-so-dos-testes-0123';

const before = { ...process.env };
for (const k of ['BLOB_READ_WRITE_TOKEN', 'QM_SECRET', 'QM_OLD_SECRET']) delete before[k];
let dir: string;
const open: (() => Promise<void>)[] = [];

/** Another server: nothing in memory, its own connections, the same data. */
async function server(env: Record<string, string>) {
  process.env = { ...before, NODE_ENV: 'test', QM_DATA_DIR: dir, ...env };
  jest.resetModules();
  const s = { ...(await import('@/lib/server/store')), ...(await import('@/lib/server/crypto')), pg: await import('@/lib/server/backends/postgres') };
  open.push(s.pg.close);
  return s;
}
type Server = Awaited<ReturnType<typeof server>>;

beforeEach(() => { dir = mkdtempSync(path.join(tmpdir(), 'qm-')); });
afterEach(async () => {
  await Promise.all(open.splice(0).map(close => close()));
  process.env = before;
  rmSync(dir, { recursive: true, force: true });
});

const places: [string, Record<string, string>][] = [['the local files', {}]];
if (PG) places.push(['Postgres', { DATABASE_URL: PG, QM_SECRET: SECRET }]);

describe.each(places)('%s', (_, env) => {
  let s: Server;
  let pre: string;
  beforeEach(async () => {
    s = await server(env);
    pre = `t${randomBytes(6).toString('hex')}`;
  });
  const sealed = async (key: string) => (await (env.DATABASE_URL ? s.pg : await import('@/lib/server/backends/disk')).read(key))!;

  it('gives back what was written, and null for what is not there', async () => {
    const v = { nome: 'Ação "ñ" 😀\n\\', n: [1, null, { a: false }], longo: 'é'.repeat(50_000) };
    expect(await s.getJSON(`${pre}/a.json`)).toBeNull();
    expect(await s.putJSON(`${pre}/a.json`, v)).toBe(true);
    expect(await s.getJSON(`${pre}/a.json`)).toEqual(v);
    expect(await s.putJSON(`${pre}/a.json`, { n: 2 })).toBe(true);
    expect(await s.getJSON(`${pre}/a.json`)).toEqual({ n: 2 });
    // Another server reads the same.
    expect(await (await server(env)).getJSON(`${pre}/a.json`)).toEqual({ n: 2 });
  });

  it('keeps only sealed text', async () => {
    await s.putJSON(`${pre}/a.json`, { segredo: 'palavra-clara' });
    const { sealed: text } = await sealed(`${pre}/a.json`);
    expect(text).toMatch(env.QM_SECRET ? /^s2\.[\w-]+$/ : /^[\w-]+$/);
    expect(Buffer.from(text, 'base64url').toString('latin1')).not.toContain('palavra-clara');
  });

  it('createOnly is a lock: of many at once, one gets it', async () => {
    const got = await Promise.all(Array.from({ length: 20 }, (_, i) => s.putJSON(`${pre}/unico.json`, { i }, { createOnly: true })));
    expect(got.filter(Boolean)).toHaveLength(1);
    expect(await s.getJSON(`${pre}/unico.json`)).toEqual({ i: got.indexOf(true) });
    await s.del(`${pre}/unico.json`);
    expect(await s.putJSON(`${pre}/unico.json`, { i: 99 }, { createOnly: true })).toBe(true);
  });

  it('ifMatch only writes on top of the version that was read', async () => {
    const key = `${pre}/a.json`;
    await s.putJSON(key, { n: 1 });
    const { tag } = await sealed(key);
    expect(await s.putJSON(key, { n: 2 }, { ifMatch: tag })).toBe(true);
    expect(await s.putJSON(key, { n: 3 }, { ifMatch: tag })).toBe(false);
    expect(await s.getJSON(key)).toEqual({ n: 2 });
    // The same value again is another version, and so is one deleted and made anew.
    const two = await sealed(key);
    await s.putJSON(key, { n: 2 });
    expect(await s.putJSON(key, { n: 4 }, { ifMatch: two.tag })).toBe(false);
    const three = await sealed(key);
    await s.del(key);
    expect(await s.putJSON(key, { n: 4 }, { ifMatch: three.tag })).toBe(false);
    expect(await s.getJSON(key)).toBeNull();
  });

  it('lists by the beginning of the key, and only that', async () => {
    const all = ['a/x.json', 'a/Y_z-1.json', 'a/b/c.json', 'ab/x.json', 'a_b/x.json', 'aXb/x.json'].map(k => `${pre}/${k}`);
    await Promise.all(all.map(k => s.putJSON(k, {})));
    const under = async (p: string) => (await s.list(`${pre}/${p}`)).sort();
    expect(await under('')).toEqual([...all].sort());
    expect(await under('a/')).toEqual(all.slice(0, 3).sort());
    // "_" is a letter like any other.
    expect(await under('a_')).toEqual([`${pre}/a_b/x.json`]);
    expect(await under('nada/')).toEqual([]);
    await expect(s.list('../')).rejects.toThrow('invalid prefix');
    await expect(s.list("x' or 1=1")).rejects.toThrow('invalid prefix');
  });

  it('deletes, and deleting again is fine', async () => {
    await s.putJSON(`${pre}/a.json`, {});
    await s.del(`${pre}/a.json`);
    await s.del(`${pre}/a.json`);
    expect(await s.list(`${pre}/`)).toEqual([]);
  });

  it('refuses a key that is not one', async () => {
    for (const key of ['../x.json', 'a//b.json', 'a.txt', '/a.json', `${'a'.repeat(300)}.json`, 'a%.json']) {
      await expect(s.getJSON(key)).rejects.toThrow('invalid store key');
      await expect(s.putJSON(key, {})).rejects.toThrow('invalid store key');
      await expect(s.del(key)).rejects.toThrow('invalid store key');
    }
  });

  it('updateJSON starts from null, stops at null, and lets an error through without writing', async () => {
    const key = `${pre}/a.json`;
    expect(await s.updateJSON<{ n: number }>(key, v => (v ? { n: 1 } : null))).toBeNull();
    expect(await s.getJSON(key)).toBeNull();
    expect(await s.updateJSON<{ n: number }>(key, v => ({ n: (v?.n ?? 0) + 1 }))).toEqual({ n: 1 });
    await expect(s.updateJSON(key, () => { throw new Error('não'); })).rejects.toThrow('não');
    expect(await s.updateJSON<{ n: number }>(key, v => ({ n: v!.n + 1 }))).toEqual({ n: 2 });
  });

  it('an update that changes nothing is not written, also when the record was changed in place', async () => {
    const key = `${pre}/a.json`;
    await s.putJSON(key, { l: [1] });
    const { tag } = await sealed(key);
    expect(await s.updateJSON<{ l: number[] }>(key, v => ({ ...v! }))).toEqual({ l: [1] });
    expect((await sealed(key)).tag).toBe(tag);
    await s.updateJSON<{ l: number[] }>(key, v => { v!.l.push(2); return v; });
    expect(await s.getJSON(key)).toEqual({ l: [1, 2] });
  });

  it('many updates at once lose nothing', async () => {
    const key = `${pre}/lista.json`;
    await Promise.all(Array.from({ length: 60 }, (_, i) => s.updateJSON<{ l: number[] }>(key, v => ({ l: [...(v?.l ?? []), i] }))));
    expect((await s.getJSON<{ l: number[] }>(key))!.l.sort((a, b) => a - b)).toEqual(Array.from({ length: 60 }, (_, i) => i));
  });
});

describe('the secret, with a database address', () => {
  const env = { DATABASE_URL: 'postgres://u:senha-do-banco@127.0.0.1:1/x' };
  it.each(['production', 'development', 'test'])('without one it stops, in %s, also with a store token around', async mode => {
    const s = await server(env);
    Object.assign(process.env, { NODE_ENV: mode, VERCEL: '1' });
    for (const token of ['', 'token-of-the-store']) {
      process.env.BLOB_READ_WRITE_TOKEN = token;
      for (const f of [() => s.encrypt('oi'), () => s.decrypt('A'.repeat(60)), () => s.stamp('x'), () => s.verifySession('a.b')]) expect(f).toThrow('QM_SECRET is required');
      await expect(s.putJSON('a.json', {})).rejects.toThrow('QM_SECRET is required');
    }
    process.env.QM_SECRET = 'curta';
    expect(() => s.encrypt('oi')).toThrow('32');
  });
  it('a database that began empty trusts no other secret, and one that came from Blob still opens what is old', async () => {
    const old = (await server({})).encrypt('oi');
    delete process.env.QM_DATA_DIR;
    const local = (await import('@/lib/server/crypto')).encrypt('oi');
    const s = await server({ ...env, QM_SECRET: SECRET });
    delete process.env.QM_DATA_DIR;
    Object.assign(process.env, { NODE_ENV: 'production', VERCEL: '1' });
    expect(s.decrypt(s.encrypt('novo'))).toBe('novo');
    for (const x of [old, local]) expect(() => s.decrypt(x)).toThrow('no longer accepted');
    process.env.DATABASE_URL = '';
    process.env.BLOB_READ_WRITE_TOKEN = 'token-1';
    delete process.env.QM_SECRET;
    const before = s.encrypt('antes');
    Object.assign(process.env, { ...env, QM_SECRET: SECRET });
    expect(s.decrypt(before)).toBe('antes');
    delete process.env.BLOB_READ_WRITE_TOKEN;
    process.env.QM_OLD_SECRET = 'token-1';
    expect(s.decrypt(before)).toBe('antes');
  });
  it('a bad address is refused without being repeated in the message', async () => {
    for (const DATABASE_URL of ['senha-do-banco', 'mysql://u:senha-do-banco@h/x']) {
      const e = await (await server({ DATABASE_URL, QM_SECRET: SECRET })).getJSON('a.json').catch(x => x as Error);
      expect(JSON.stringify(e, Object.getOwnPropertyNames(e))).not.toContain('senha-do-banco');
      expect(String(e)).toContain('not a Postgres address');
    }
  });
});

(PG ? describe : describe.skip)('only Postgres', () => {
  const env = { DATABASE_URL: PG, QM_SECRET: SECRET };
  const admin = async <T>(f: (sql: postgres.Sql) => Promise<T>) => {
    const sql = postgres(PG, { max: 1, onnotice: () => undefined });
    try {
      return await f(sql);
    } finally {
      await sql.end();
    }
  };

  it('makes its table alone, also when many servers find it missing together', async () => {
    await admin(sql => sql`drop table if exists registros`);
    const all: Server[] = [];
    for (let i = 0; i < 12; i++) all.push(await server(env));
    await Promise.all(all.map((s, i) => s.putJSON(`criacao/${i}.json`, { i })));
    expect(await all[0].list('criacao/')).toHaveLength(12);
  });

  it('many servers on the same record lose nothing', async () => {
    const key = `corrida/${randomBytes(6).toString('hex')}.json`;
    const all: Server[] = [];
    for (let i = 0; i < 30; i++) all.push(await server(env));
    // Everyone of a class at the same instant, then three each, in any order.
    await Promise.all(all.flatMap((s, i) => [0, 1, 2].map(j => s.updateJSON<{ l: string[] }>(key, v => ({ l: [...(v?.l ?? []), `${i}.${j}`] })))));
    expect(new Set((await all[0].getJSON<{ l: string[] }>(key))!.l).size).toBe(90);
  }, 60_000);

  it('a record with a time to live goes away, and its key can be used again', async () => {
    const s = await server(env);
    const key = `prazo/${randomBytes(6).toString('hex')}.json`;
    await s.putJSON(key, { n: 1 }, { ttlDays: 1 });
    expect(await s.putJSON(key, { n: 2 }, { createOnly: true })).toBe(false);
    const { tag } = (await s.pg.read(key))!;
    await admin(sql => sql`update registros set vence = now() - interval '1 second' where chave = ${key}`);
    expect(await s.getJSON(key)).toBeNull();
    expect(await s.list('prazo/')).not.toContain(key);
    expect(await s.putJSON(key, { n: 3 }, { ifMatch: tag })).toBe(false);
    // Another server cleans up when it writes one of these.
    await (await server(env)).putJSON(`${key.slice(0, -5)}b.json`, {}, { ttlDays: 1 });
    expect(await admin(sql => sql`select 1 from registros where chave = ${key}`)).toHaveLength(0);
    expect(await s.putJSON(key, { n: 4 }, { createOnly: true })).toBe(true);
    // Written without one, it stays.
    await s.putJSON(key, { n: 5 });
    expect((await admin(sql => sql`select vence from registros where chave = ${key}`))[0].vence).toBeNull();
  });

  it('goes on after the database drops every connection', async () => {
    const s = await server(env);
    const key = `queda/${randomBytes(6).toString('hex')}.json`;
    await s.putJSON(key, { n: 0 });
    for (let i = 1; i <= 5; i++) {
      await admin(sql => sql`select pg_terminate_backend(pid) from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid()`);
      expect(await s.updateJSON<{ n: number }>(key, v => ({ n: v!.n + 1 }))).toEqual({ n: i });
    }
  });

  it('a write that is repeated because its answer got lost counts once', async () => {
    const s = await server(env);
    const key = `repetida/${randomBytes(6).toString('hex')}.json`;
    expect(await s.pg.write(key, 'a', { createOnly: true, tag: 't1' })).toBe(true);
    expect(await s.pg.write(key, 'a', { createOnly: true, tag: 't1' })).toBe(true);
    expect(await s.pg.write(key, 'b', { ifMatch: 't1', tag: 't2' })).toBe(true);
    expect(await s.pg.write(key, 'b', { ifMatch: 't1', tag: 't2' })).toBe(true);
    expect(await s.pg.write(key, 'c', { ifMatch: 't1', tag: 't3' })).toBe(false);
  });
});
