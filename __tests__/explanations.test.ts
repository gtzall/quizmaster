jest.mock('next/cache', () => ({ unstable_cache: (f: () => unknown) => f, revalidateTag: () => undefined }));
jest.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined, set: () => undefined, delete: () => undefined }) }));

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { POST } from '@/app/api/admin/explicacoes/route';
import { changeExplanation, readings, shownCount, teller } from '@/lib/server/explanations';
import { checkAnswer, openRound, readRound } from '@/lib/server/rounds';
import { EXPLAINED } from '@/lib/questions/explicadas';

let dir: string;
const env = process.env as Record<string, string | undefined>;
beforeAll(() => {
  delete env.BLOB_READ_WRITE_TOKEN;
  dir = mkdtempSync(path.join(tmpdir(), 'qm-e-'));
  env.QM_DATA_DIR = dir;
});
afterEach(() => void (env.NODE_ENV = 'test'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const [q] = EXPLAINED;
const get = async () => (await readings())[0];
const read = async () => {
  const { passos, erradas } = await get();
  return changeExplanation(q.id, { action: 'read', seen: { passos, erradas } });
};
/** What a student gets while the owner has not read it: the key, and the news that a text is waiting. */
const WAITING = { explanation: null, review: true };
const told = async (choice: number | null) => (await teller())(q.id, choice);

it('keeps an unread explanation from students in production, until the owner reads it', async () => {
  expect(await told(1)).toMatchObject({ explanation: expect.stringContaining('A letra B') });
  env.NODE_ENV = 'production';
  expect(await told(1)).toEqual(WAITING);
  expect(await shownCount()).toBe(0);
  await read();
  expect(await told(1)).toMatchObject({ explanation: expect.stringContaining('A letra B') });
  expect(await shownCount()).toBe(1);
  expect((await readings()).filter(r => !r.read)).toHaveLength(EXPLAINED.length - 1);
  await changeExplanation(q.id, { action: 'unread' });
  expect(await told(1)).toEqual(WAITING);
});

it('tells the student about the option marked, and the most tempting one when right or blank', async () => {
  const wrong = [0, 1, 2, 3, 4].filter(i => i !== q.correct);
  const round = readRound(openRound({ uid: null, mode: 'treino', label: 'x', questions: [q] }).ticket)!;
  for (const i of wrong) {
    const other = { ...round, id: `r${i}` };
    expect((await checkAnswer(other, 0, i, 1000))!.explanation).toContain(`A letra ${'ABCDE'[i]} `);
  }
  const tempting = `A letra ${(await get()).engana} `;
  expect((await told(q.correct)).explanation).toContain(tempting);
  expect((await told(null)).explanation).toContain(tempting);
});

it('puts the version of the owner before the file, asks for a new reading, and can go back', async () => {
  await read();
  const { erradas } = await get();
  const edit = { action: 'edit' as const, passos: ['Um passo do dono.'], erradas: { ...erradas, B: 'A letra B, nas palavras do dono.' } };
  expect(await changeExplanation(q.id, edit)).toMatchObject({ own: true, read: false });
  env.NODE_ENV = 'production';
  expect(await told(1)).toEqual(WAITING);
  await read();
  expect((await told(1)).explanation).toBe('Um passo do dono.\nA letra B, nas palavras do dono.');
  // Back to the file: that text was read once, but the mark belongs to the last one read.
  expect(await changeExplanation(q.id, { action: 'restore' })).toMatchObject({ own: false, read: false });
  expect(await told(1)).toEqual(WAITING);
});

it('hides a read one, and refuses a mark on a text that changed meanwhile or a missing reason', async () => {
  await read();
  env.NODE_ENV = 'production';
  await changeExplanation(q.id, { action: 'hide' });
  // Hidden is not waiting: the student is not promised anything.
  expect(await told(1)).toEqual({ explanation: null });
  await changeExplanation(q.id, { action: 'show' });
  expect((await told(1)).explanation).not.toBeNull();
  expect(await changeExplanation(q.id, { action: 'read', seen: { passos: ['outro'], erradas: {} } })).toMatch(/mudou em outra aba/);
  expect(await changeExplanation(q.id, { action: 'edit', passos: ['a'], erradas: { B: 'só uma delas' } })).toMatch(/cada alternativa errada/);
  expect(await changeExplanation('enem-1900-1', { action: 'hide' })).toMatch(/não tem explicação/);
});

it('answers only the administrator', async () => {
  const res = await POST(new Request('http://localhost/api', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: q.id, change: { action: 'hide' } }) }));
  expect(res.status).toBe(401);
});
