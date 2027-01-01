/** @jest-environment node */
/** The script that takes the data from Blob to Postgres, against a stand-in for Blob. Runs with QM_TEST_DATABASE_URL, see armazenamento.test.ts. */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import postgres from 'postgres';

const FIRST = process.env.QM_TEST_DATABASE_URL ?? '';
/** A database of its own, because the other tests use theirs at the same time. */
const PG = FIRST && Object.assign(new URL(FIRST), { pathname: '/qm_teste_migrar' }).href;
const can = PG && (process.features as { typescript?: unknown }).typescript;
const TOKEN = 'token-do-blob-de-teste';
const SECRET = 'segredo-proprio-so-dos-testes-0123';
const DAY = 86_400_000;

/** Reads from a file and has no way to write or delete: a script that tried would fail. */
const FAKE = `
import { readFileSync } from 'node:fs';
const all = () => JSON.parse(readFileSync(process.env.FAKE_BLOB, 'utf8'));
export class BlobPreconditionFailedError extends Error {}
export const list = async ({ cursor, limit }) => {
  const keys = Object.entries(all());
  const from = Number(cursor ?? 0);
  return { blobs: keys.slice(from, from + 3).map(([pathname, r]) => ({ pathname, uploadedAt: new Date(r.at) })), hasMore: from + 3 < keys.length, cursor: String(from + 3) };
};
export const get = async key => {
  const r = all()[key];
  return r ? { statusCode: 200, stream: new Blob([r.body]).stream(), blob: { etag: r.etag } } : null;
};
export const put = () => { throw new Error('WROTE TO BLOB'); };
export const del = put;
`;

(can ? describe : describe.skip)('moving from Blob to Postgres', () => {
  let dir: string;
  let store: Record<string, { body: string; etag: string; at: number }>;
  const env = { DATABASE_URL: PG, QM_SECRET: SECRET, BLOB_READ_WRITE_TOKEN: TOKEN };
  const sql = postgres(PG || 'postgres://127.0.0.1/x', { max: 1, onnotice: () => undefined });
  const crypto = async (e: Record<string, string>) => {
    for (const k of ['DATABASE_URL', 'QM_SECRET', 'BLOB_READ_WRITE_TOKEN', 'QM_OLD_SECRET']) delete process.env[k];
    Object.assign(process.env, e);
    return import('@/lib/server/crypto');
  };
  let n = 0;
  const has = async (key: string, v: unknown, e: Record<string, string> = { BLOB_READ_WRITE_TOKEN: TOKEN }, at = Date.now()) => {
    store[key] = { body: (await crypto(e)).encrypt(JSON.stringify(v)), etag: `"${++n}"`, at };
  };
  const run = (args: string[] = [], e: Record<string, string> = {}) => {
    writeFileSync(path.join(dir, 'blob.json'), JSON.stringify(store));
    const r = spawnSync(process.execPath, ['--import', path.join(dir, 'hook.mjs'), 'scripts/migrar-banco.mjs', ...args], {
      encoding: 'utf8',
      env: { PATH: process.env.PATH, NODE_ENV: 'production', VERCEL: '1', FAKE_BLOB: path.join(dir, 'blob.json'), ...env, ...e } as unknown as NodeJS.ProcessEnv,
    });
    return { code: r.status, out: r.stdout + r.stderr };
  };
  const rows = () => sql<{ chave: string; valor: string; versao: string; vence: Date | null }[]>`select * from registros order by chave`;
  const opened = async () => {
    const { decrypt } = await crypto({ DATABASE_URL: PG, QM_SECRET: SECRET });
    return Object.fromEntries((await rows()).map(r => [r.chave, JSON.parse(decrypt(r.valor)) as unknown]));
  };

  beforeAll(async () => {
    const first = postgres(FIRST, { max: 1 });
    if (!(await first`select 1 from pg_database where datname = 'qm_teste_migrar'`).length) await first`create database qm_teste_migrar`;
    await first.end();
  });
  beforeEach(async () => {
    dir = mkdtempSync(path.join(tmpdir(), 'qm-migrar-'));
    writeFileSync(path.join(dir, 'fake.mjs'), FAKE);
    writeFileSync(path.join(dir, 'hook.mjs'), `import { registerHooks } from 'node:module';\nregisterHooks({ resolve: (s, c, next) => (s === '@vercel/blob' ? { url: new URL('fake.mjs', import.meta.url).href, shortCircuit: true } : next(s, c)) });`);
    await sql`drop table if exists registros`;
    store = {};
    await has('users/ana.json', { nome: 'Ana Segredo', n: 1 });
    await has('users/bia.json', { nome: 'Bia', n: 1 }, { BLOB_READ_WRITE_TOKEN: TOKEN, QM_SECRET: SECRET });
    await has('apelidos/apelidodaana.json', { userId: 'ana' });
    await has('redacoes/ana.json', { lista: ['ação'.repeat(3000)] });
    await has('desafios/abc.json', { code: 'abc' }, undefined, Date.now() - 10 * DAY);
    await has('desafios/velho.json', { code: 'velho' }, undefined, Date.now() - 61 * DAY);
    await has('explicacoes.json', {});
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));
  afterAll(() => sql.end());

  it('looks without writing, copies, and opens everything with the new secret alone', async () => {
    const dry = run();
    expect([dry.code, dry.out]).toEqual([0, expect.stringContaining('Com --gravar: 6 novos e 0 mudados')]);
    expect(await rows()).toHaveLength(0);

    const was = createHash('sha256').update(JSON.stringify(store)).digest('hex');
    const real = run(['--gravar']);
    expect([real.code, real.out]).toEqual([0, expect.stringContaining('Tudo certo: 6 de 6')]);
    expect(createHash('sha256').update(readFileSync(path.join(dir, 'blob.json'))).digest('hex')).toBe(was);
    for (const out of [dry.out, real.out]) for (const secret of ['Segredo', 'apelidodaana', 'ana.json', TOKEN, SECRET, 'teste:teste']) expect(out).not.toContain(secret);

    // crypto() here has no store token: nothing depends on it any more.
    expect(await opened()).toMatchObject({ 'users/ana.json': { nome: 'Ana Segredo' }, 'users/bia.json': { nome: 'Bia' }, 'redacoes/ana.json': { lista: ['ação'.repeat(3000)] }, 'explicacoes.json': {} });
    const challenge = (await rows()).find(r => r.chave === 'desafios/abc.json')!;
    expect(Math.round((challenge.vence!.getTime() - Date.now()) / DAY)).toBe(50);
  }, 60_000);

  it('can be repeated: takes what changed, leaves what did not, and drops what was deleted', async () => {
    run(['--gravar']);
    const first = await rows();
    await has('users/ana.json', { nome: 'Ana', n: 2 });
    await has('users/caio.json', { nome: 'Caio' });
    delete store['users/bia.json'];
    const again = run(['--gravar']);
    expect([again.code, again.out]).toEqual([0, expect.stringContaining('1 foram apagados no Blob')]);
    const now = await opened();
    expect(now).toMatchObject({ 'users/ana.json': { n: 2 }, 'users/caio.json': {} });
    expect(now).not.toHaveProperty(['users/bia.json']);
    const same = (k: string, l: typeof first) => l.find(r => r.chave === k)?.valor;
    expect(same('redacoes/ana.json', await rows())).toBe(same('redacoes/ana.json', first));
  }, 60_000);

  it('stops when the site already lives there, and then only brings what is missing', async () => {
    run(['--gravar']);
    await sql`update registros set versao = 'do-site' where chave = 'users/ana.json'`;
    const kept = (await rows()).find(r => r.chave === 'users/ana.json')!.valor;
    await has('users/ana.json', { nome: 'Ana', n: 9 });
    await has('users/caio.json', { nome: 'Caio' });
    const stop = run(['--gravar']);
    expect([stop.code, stop.out]).toEqual([1, expect.stringContaining('O site já gravou 1 registros')]);
    expect(await rows()).toHaveLength(6);
    const more = run(['--gravar', '--completar']);
    expect([more.code, more.out]).toEqual([0, expect.stringContaining('Tudo certo')]);
    expect(await rows()).toHaveLength(7);
    expect((await rows()).find(r => r.chave === 'users/ana.json')!.valor).toBe(kept);
  }, 60_000);

  it('writes nothing when a record does not open, and says what to do', async () => {
    await has('users/outra.json', { nome: 'x' }, { BLOB_READ_WRITE_TOKEN: 'token-antigo' });
    const stop = run(['--gravar']);
    expect([stop.code, stop.out]).toEqual([1, expect.stringContaining('1 em users')]);
    expect(stop.out).toContain('QM_OLD_SECRET');
    expect(await rows()).toHaveLength(0);
    expect(run(['--gravar', '--pular']).code).toBe(0);
    expect(await rows()).toHaveLength(6);
  }, 60_000);

  it('asks for what it needs', () => {
    for (const k of Object.keys(env)) expect(run([], { [k]: '' })).toMatchObject({ code: 1, out: expect.stringContaining(`Falta a variável ${k}`) as string });
    expect(run([], { QM_SECRET: 'curta' })).toMatchObject({ code: 1, out: expect.stringContaining('32') as string });
    expect(run(['--grava'])).toMatchObject({ code: 1, out: expect.stringContaining('Opção desconhecida') as string });
  }, 60_000);
});
