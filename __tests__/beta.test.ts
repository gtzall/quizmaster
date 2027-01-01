jest.mock('next/cache', () => ({ unstable_cache: (f: () => unknown) => f, revalidateTag: () => undefined }));
jest.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined, set: () => undefined, delete: () => undefined }) }));

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { POST as login } from '@/app/api/auth/login/route';
import { POST as signup } from '@/app/api/auth/signup/route';
import { GET as questions } from '@/app/api/questions/route';
import { betaFechado, conviteVale } from '@/lib/server/beta';
import { list } from '@/lib/server/store';

const root = mkdtempSync(path.join(tmpdir(), 'qm-b-'));
beforeEach(() => {
  delete process.env.BLOB_READ_WRITE_TOKEN;
  delete process.env.QM_BETA_CODES;
  process.env.QM_DATA_DIR = mkdtempSync(path.join(root, 'd-'));
  process.env.VERCEL = '1';
});
afterAll(() => {
  delete process.env.VERCEL;
  delete process.env.QM_BETA_CODES;
  rmSync(root, { recursive: true, force: true });
});

let n = 0;
const post = (corpo: unknown, ip: string) => new Request('http://localhost/api', { method: 'POST', headers: { 'content-type': 'application/json', 'x-vercel-forwarded-for': ip }, body: JSON.stringify(corpo) });
const criar = (convite?: string, ip = '203.0.113.1') => signup(post({ name: 'Ana', email: `p${n++}@example.com`, password: 'tres palavras juntas', ...(convite !== undefined && { convite }) }, ip));

it('is open while the variable is empty, whatever comes as a code', async () => {
  for (const v of [undefined, '', '  ']) {
    if (v === undefined) delete process.env.QM_BETA_CODES;
    else process.env.QM_BETA_CODES = v;
    expect(betaFechado()).toBe(false);
    expect((await criar()).status).toBe(201);
  }
  expect((await criar('qualquer coisa')).status).toBe(201);
});

it('takes any code of the list, typed in any way, and no other', () => {
  process.env.QM_BETA_CODES = 'turma-azul-27, Banca9Coral ,curto';
  for (const c of ['turma-azul-27', ' TURMA AZUL 27 ', 'turmaazul27', 'banca9coral']) expect(conviteVale(c)).toBe(true);
  for (const c of ['', 'turma', 'turma-azul-2', 'turma-azul-27,banca9coral', 'curto', 'x'.repeat(80)]) expect(conviteVale(c)).toBe(false);
});

it('closes for everybody when the list has no good code', async () => {
  process.env.QM_BETA_CODES = 'abc,,-';
  expect(betaFechado()).toBe(true);
  for (const c of ['abc', '', '-', ',']) expect((await criar(c, '203.0.113.2')).status).toBe(403);
});

it('creates nothing without the code, and does not say whether the e-mail has an account', async () => {
  process.env.QM_BETA_CODES = 'turma-azul-27';
  const mesma = { name: 'Ana', email: 'ja@example.com', password: 'tres palavras juntas' };
  expect((await criar()).status).toBe(403);
  expect((await criar('errado-errado')).status).toBe(403);
  const antes = await list('');
  expect(antes.filter(k => !k.startsWith('tentativas/'))).toEqual([]);
  expect((await signup(post({ ...mesma, convite: 'turma azul 27' }, '203.0.113.3'))).status).toBe(201);
  expect((await signup(post(mesma, '203.0.113.3'))).status).toBe(403);
  // Who already has an account goes in as always, and studying never asks.
  expect((await login(post({ email: mesma.email, password: mesma.password }, '203.0.113.3'))).status).toBe(200);
  expect((await questions(new Request('http://localhost/api/questions?source=primeiras&mode=treino&parte=0&count=2'))).status).toBe(200);
});

it('slows down who tries to guess, and only them', async () => {
  process.env.QM_BETA_CODES = 'turma-azul-27';
  jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask', 'Date'] });
  const vistos: number[] = [];
  for (let i = 0; i < 26; i++) {
    const r = criar(`errado-${i}-errado`, '203.0.113.9');
    let volta: Response | undefined;
    void r.then(x => (volta = x));
    while (!volta) {
      jest.advanceTimersByTime(1000);
      await new Promise(f => setImmediate(f));
    }
    vistos.push(volta.status);
  }
  jest.useRealTimers();
  expect(vistos.slice(0, 10)).toEqual(Array(10).fill(403));
  expect(vistos.at(-1)).toBe(429);
  expect((await criar('turma-azul-27', '203.0.113.10')).status).toBe(201);
});
