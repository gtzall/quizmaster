jest.mock('next/cache', () => ({ unstable_cache: (f: () => unknown) => f, revalidateTag: () => undefined }));
// A copy, so that each test can put something in front of the store.
jest.mock('@/lib/server/backends/disk', () => ({ __esModule: true, ...jest.requireActual('@/lib/server/backends/disk') }));

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import * as disk from '@/lib/server/backends/disk';
import { createUser, getUser, type UserRecord } from '@/lib/server/auth';
import { createClass, getClass, joinClass, removeMember } from '@/lib/server/classes';
import { deleteAccount } from '@/lib/server/leave';
import { getPlayer, saveProfile } from '@/lib/server/players';
import { all, poolOf } from '@/lib/server/pool';
import { getQuiz, saveQuiz } from '@/lib/server/quizzes';
import { getJSON, list, putJSON } from '@/lib/server/store';

let root: string;
beforeAll(() => {
  delete process.env.BLOB_READ_WRITE_TOKEN;
  root = mkdtempSync(path.join(tmpdir(), 'qm-leave-'));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));
afterEach(() => jest.restoreAllMocks());

const now = new Date().toISOString();
const NICK = 'Vai Embora';
/** One of everything a person can leave behind, beside the same things of two other people. */
async function world() {
  process.env.QM_DATA_DIR = mkdtempSync(path.join(root, 'w-'));
  const person = async (name: string, nick: string) => {
    const u = await createUser(`Fulana ${name}`, `${name}@example.com`, 'senha-de-teste');
    if (u === 'taken') throw new Error('unexpected');
    await saveProfile(u, { nick, open: true });
    return u;
  };
  const [ana, bia, caio] = [await person('ana', NICK), await person('bia', 'Fica Aqui'), await person('caio', 'Fica Tambem')];
  const group = async (u: UserRecord) => {
    const c = await createClass(u.id, 1);
    if (typeof c === 'string') throw new Error(c);
    return c;
  };
  const [hers, other, out] = [await group(ana), await group(bia), await group(bia)];
  for (const u of [bia, caio]) await joinClass(u.id, hers);
  for (const c of [other, out]) await joinClass(ana.id, c);
  expect(await removeMember(bia.id, out, NICK)).toBe(true);

  const quiz = (u: UserRecord, nick: string) => saveQuiz({ title: `Quiz de ${nick}`, description: '', subject: 'Artes', visibility: 'public', questions: [] }, { id: u.id, nick });
  await quiz(ana, NICK);
  await quiz(ana, NICK);
  const stays = await quiz(bia, 'Fica Aqui');

  const from = (u: UserRecord | null, nick: string | null) => ({ questions: [], answers: [], by: { userId: u?.id ?? null, nick, look: 'nerd' }, createdAt: now });
  for (let i = 2; i < 10; i++) {
    const mine = i % 3 === 0;
    await putJSON(`desafios/abcdefghj${i}.json`, { code: `abcdefghj${i}`, ...(mine ? from(ana, NICK) : from(bia, 'Fica Aqui')) });
    await putJSON(`desafio-respostas/abcdefghj${i}/${caio.id}.json`, { id: caio.id, nick: 'Fica Tambem' });
    if (!mine) await putJSON(`desafio-respostas/abcdefghj${i}/${ana.id}.json`, { id: ana.id, nick: NICK });
    const people = [bia, ...(mine ? [ana] : [])].map(u => ({ id: `folha-${i}`, uid: u.id, nick: u === ana ? NICK : 'Fica Aqui', look: 'nerd', certas: 1, total: 2, ms: 3 }));
    await putJSON(`desafios-prova/abcdefghj${i}.json`, { code: `abcdefghj${i}`, prova: 'x', em: now, gente: people });
  }
  for (const kind of ['progress', 'folhas', 'favoritos', 'redacoes', 'planos']) for (const u of [ana, bia]) await putJSON(`${kind}/${u.id}.json`, {});
  return { ana, bia, caio, hers, other, stays };
}
type World = Awaited<ReturnType<typeof world>>;

/** Nothing names who left, and the others have all that was theirs. */
async function gone({ ana, bia, caio, hers, other, stays }: World) {
  const records = await Promise.all((await list('')).map(async k => k + JSON.stringify(await getJSON(k))));
  expect(records.filter(r => r.includes(ana.id) || /Vai Embora|vaiembora/.test(r))).toEqual([]);
  expect(await getClass(hers.code)).toBeNull();
  expect(await list(`turma-membros/${hers.code}/`)).toEqual([]);
  expect((await getPlayer(bia.id)).classes).toContain(other.code);
  expect((await getPlayer(caio.id)).classes).toEqual([]);
  expect((await getQuiz(stays.id))?.by).toBe('Fica Aqui');
  expect(await list('desafios/')).toHaveLength(8);
  expect(await getJSON('desafios/abcdefghj2.json')).toMatchObject({ by: { nick: 'Fica Aqui', userId: bia.id } });
  expect(await getJSON('desafios/abcdefghj3.json')).toMatchObject({ by: { nick: null, userId: null, look: 'nerd' } });
  expect(await getJSON('desafios-prova/abcdefghj3.json')).toMatchObject({ gente: [{ uid: bia.id }] });
  expect(await list('desafio-respostas/')).toHaveLength(8);
  for (const kind of ['progress', 'folhas', 'favoritos', 'redacoes', 'planos']) expect(await list(`${kind}/`)).toEqual([`${kind}/${bia.id}.json`]);
}

describe('leaving', () => {
  it('asks the store at most eight things at a time, and not one by one', async () => {
    const w = await world();
    const real = { read: disk.read, write: disk.write, del: disk.del };
    let [busy, most] = [0, 0];
    for (const name of ['read', 'write', 'del'] as const)
      jest.spyOn(disk, name).mockImplementation((async (...args: unknown[]) => {
        most = Math.max(most, ++busy);
        await new Promise(r => setTimeout(r, 5));
        try {
          return await (real[name] as (...a: unknown[]) => Promise<unknown>)(...args);
        } finally {
          busy--;
        }
      }) as never);
    await deleteAccount(w.ana);
    jest.restoreAllMocks();
    expect(most).toBe(8);
    await gone(w);
  });

  it('can be asked for again wherever it stopped, and then finishes', async () => {
    let stops = 0;
    // Every third write or deletion is a place to stop: enough to go through each kind of record.
    for (let at = 1; ; at += 3) {
      const w = await world();
      const real = { write: disk.write, del: disk.del };
      let n = 0;
      for (const name of ['write', 'del'] as const)
        jest.spyOn(disk, name).mockImplementation((async (...args: unknown[]) => {
          if (++n >= at) throw new Error('store is down');
          return (real[name] as (...a: unknown[]) => Promise<unknown>)(...args);
        }) as never);
      const failed = await deleteAccount(w.ana).then(() => false, () => true);
      const after = n;
      await new Promise(r => setTimeout(r, 10));
      // Nothing is still being written behind the answer.
      expect(n).toBe(after);
      jest.restoreAllMocks();
      if (failed) {
        stops++;
        expect(await getUser(w.ana.id)).not.toBeNull();
        await deleteAccount(w.ana);
      }
      expect(await getUser(w.ana.id)).toBeNull();
      await gone(w);
      if (!failed) break;
    }
    expect(stops).toBeGreaterThan(8);
  }, 120_000);
});

describe('the pool', () => {
  it('starts nothing new after a failure, and waits for what is running', async () => {
    const pool = poolOf(2);
    const done: number[] = [];
    const job = (i: number) =>
      pool(async () => {
        await new Promise(r => setTimeout(r, i === 0 ? 1 : 20));
        if (i === 0) throw new Error('no');
        done.push(i);
      });
    await expect(all([0, 1, 2, 3].map(job))).rejects.toThrow('no');
    expect(done).toEqual([1]);
  });
});
