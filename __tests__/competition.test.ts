const jar = new Map<string, string>();
jest.mock('next/headers', () => ({
  cookies: async () => ({
    get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined),
    set: (k: string, v: string) => void jar.set(k, v),
    delete: (k: string) => void jar.delete(k),
  }),
}));
jest.mock('next/cache', () => ({ unstable_cache: (f: () => unknown) => f, revalidateTag: () => undefined }));

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { GET as getQuestions } from '@/app/api/questions/route';
import { POST as check } from '@/app/api/rodadas/conferir/route';
import { POST as finish } from '@/app/api/rodadas/entregar/route';
import { POST as setup } from '@/app/api/admin/setup/route';
import { POST as newChallenge } from '@/app/api/desafios/route';
import { GET as seeChallenge, POST as reactTo } from '@/app/api/desafios/[code]/route';
import { GET as getRanking } from '@/app/api/ranking/route';
import { earned } from '@/lib/game/badges';
import { nickProblem, suggestNick } from '@/lib/game/nickname';
import { dayOf, periodPoints, periodStart, place, streak, type RoundFacts, type Runner } from '@/lib/game/ranking';
import { LOCAL_QUESTIONS } from '@/lib/questions/local';
import type { Question } from '@/lib/questions/types';
import { createUser, startSession, type UserRecord } from '@/lib/server/auth';
import { createClass, getClass, joinClass, leaveClass, readCode, removeMember } from '@/lib/server/classes';
import { changePlayer, countRound, getPlayer, ranking, saveProfile } from '@/lib/server/players';
import { openRound, proofOf, readRound } from '@/lib/server/rounds';
import { updateJSON } from '@/lib/server/store';

let dir: string;
beforeAll(() => {
  delete process.env.BLOB_READ_WRITE_TOKEN;
  dir = mkdtempSync(path.join(tmpdir(), 'qm-comp-'));
  process.env.QM_DATA_DIR = dir;
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

let n = 0;
async function person(nick?: string, open = true): Promise<UserRecord> {
  const u = await createUser('Pessoa Teste', `p${++n}@example.com`, 'senha-de-teste');
  if (u === 'taken') throw new Error('unexpected');
  if (nick) expect(typeof (await saveProfile(u, { nick, open }))).toBe('object');
  return u;
}
const post = (body: unknown, headers: Record<string, string> = {}) => new Request('http://localhost/api', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
const key = (q: Question) => LOCAL_QUESTIONS.find(l => l.id === q.id)!.correct;

interface Out {
  correct: number;
  proof: string | null;
  keys?: { correct: number }[];
  score: { gained: number; counted: boolean; repeated: number; free: boolean; badges: string[] } | null;
}
async function open(mode: string, count = 5) {
  const res = await getQuestions(new Request(`http://localhost/api/questions?source=local&count=${count}&mode=${mode}`));
  return (await res.json()) as { ticket: string; questions: Question[] };
}
const answer = async (ticket: string, index: number, choice: number | null) => (await (await check(post({ ticket, index, choice }))).json()) as { choice: number | null; correct: number; receipt: string };
const hand = async (body: unknown) => (await (await finish(post(body))).json()) as Out;
/** Lets time pass, so the speed limit does not interfere. */
const later = (min: number) => jest.spyOn(Date, 'now').mockReturnValue(Date.now() + min * 60_000);
afterEach(() => jest.restoreAllMocks());

describe('points come from answers the server checked', () => {
  it('never sends the key, corrects one by one and adds ten a hit', async () => {
    await startSession((await person('Clipe Um')).id, 'user');
    const r = await open('treino');
    expect(r.questions.every(q => q.correct === -1 && q.explanation === null)).toBe(true);
    const receipts: string[] = [];
    for (const [i, q] of r.questions.entries()) {
      const c = await answer(r.ticket, i, i === 0 ? (key(q) + 1) % 5 : key(q));
      expect(c.correct).toBe(key(q));
      receipts.push(c.receipt);
    }
    later(5);
    const out = await hand({ ticket: r.ticket, receipts });
    expect(out.correct).toBe(4);
    expect(out.score?.gained).toBe(40);
    // The same round again is worth nothing.
    expect((await hand({ ticket: r.ticket, receipts })).score).toMatchObject({ gained: 0, counted: false });
  });

  it('keeps the first answer when someone answers again after the correction', async () => {
    const r = await open('treino');
    const wrong = (key(r.questions[0]) + 1) % 5;
    await answer(r.ticket, 0, wrong);
    const again = await answer(r.ticket, 0, key(r.questions[0]));
    expect(again.choice).toBe(wrong);
    const both = await Promise.all([answer(r.ticket, 1, wrong), answer(r.ticket, 1, key(r.questions[1]))]);
    expect(both[0].choice).toBe(both[1].choice);
  });

  it('ignores posted scores, forged or borrowed receipts and a changed ticket', async () => {
    await startSession((await person('Clipe Dois')).id, 'user');
    const r = await open('treino');
    const other = await open('treino');
    const borrowed = await Promise.all(other.questions.map((q, i) => answer(other.ticket, i, key(q))));
    later(5);
    const out = await hand({ ticket: r.ticket, correct: 5, points: 9999, answers: r.questions.map(key), receipts: [...borrowed.map(b => b.receipt), `0.${key(r.questions[0])}.10.AAAA`] });
    expect(out.correct).toBe(0);
    expect(out.score?.gained).toBe(0);
    // Two tabs with the same exam: the first card counts, and the second tab is told which one it was.
    const exam = openRound({ uid: null, mode: 'prova', label: 'Prova', questions: LOCAL_QUESTIONS.slice(0, 3) });
    const cards = [];
    for (const answers of [[0, 1, null], [2, 2, 2]]) cards.push(((await (await finish(post({ ticket: exam.ticket, receipts: [], answers }))).json()) as { answers: (number | null)[] }).answers);
    expect(cards).toEqual([[0, 1, null], [0, 1, null]]);
    expect((await finish(post({ ticket: `${r.ticket.slice(0, -4)}AAAA`, receipts: [] }))).status).toBe(410);
  });

  it('takes one hand-in per exam, so the key it returns is useless for a second', async () => {
    await startSession((await person('Clipe Tres')).id, 'user');
    const r = await open('prova');
    expect((await check(post({ ticket: r.ticket, index: 0, choice: 0 }))).status).toBe(422);
    later(20);
    const blank = await hand({ ticket: r.ticket });
    const out = await hand({ ticket: r.ticket, answers: blank.keys!.map(k => k.correct) });
    expect(out.correct).toBe(0);
    expect(out.score?.gained).toBe(0);
  });

  it('gives nothing to another account, to a robot-fast round or to a question seen this week', async () => {
    const ana = await person('Giz Um');
    await startSession(ana.id, 'user');
    const r = await open('prova');
    const answers = r.questions.map(key);
    await startSession((await person('Giz Dois')).id, 'user');
    expect((await hand({ ticket: r.ticket, answers })).score).toBeNull();
    await startSession(ana.id, 'user');
    expect((await hand({ ticket: r.ticket, answers })).score?.gained).toBe(0);
    const facts: RoundFacts = { mode: 'treino', total: 1, answered: 1, correct: 1, run: 1, inTime: false, hour: 12, byArea: {} };
    const hit = [{ id: 'x1', area: 'matematica' as const, right: true }];
    expect((await countRound(ana.id, 'r1', facts, hit, 9)).gained).toBe(10);
    expect((await countRound(ana.id, 'r2', facts, hit, 9)).gained).toBe(0);
  });

  it('gives a visitor round to the account made at the end, and to that one only', async () => {
    jar.clear();
    const r = await open('treino');
    const receipts = await Promise.all(r.questions.map(async (q, i) => (await answer(r.ticket, i, key(q))).receipt));
    later(5);
    expect((await hand({ ticket: r.ticket, receipts })).score).toBeNull();
    await startSession((await person('Cola Um')).id, 'user');
    expect((await hand({ ticket: r.ticket, receipts })).score?.gained).toBe(50);
    await startSession((await person('Cola Dois')).id, 'user');
    expect((await hand({ ticket: r.ticket, receipts })).score).toBeNull();
  });

  it('pays nothing for a key this browser or account saw first in another round', async () => {
    jar.clear();
    const ids = LOCAL_QUESTIONS.map(q => q.id).join(',');
    const chosen = async () => (await (await getQuestions(new Request(`http://localhost/api/questions?source=revisao&count=20&ids=${ids}`))).json()) as { ticket: string; questions: Question[] };
    const peek = await chosen();
    await Promise.all(peek.questions.slice(0, 19).map((_, i) => answer(peek.ticket, i, null)));

    await startSession((await person('Espiao Um')).id, 'user');
    const r = await open('prova', 20);
    later(20);
    const out = await hand({ ticket: r.ticket, answers: r.questions.map(key) });
    expect(out).toMatchObject({ correct: 20, score: { gained: 10, repeated: 19 } });

    // The account remembers too, on another device and before anything is handed in.
    const spy = await person('Espiao Dois');
    jar.clear();
    await startSession(spy.id, 'user');
    const half = await open('treino', 20);
    await Promise.all(half.questions.map((_, i) => answer(half.ticket, i, null)));
    jar.clear();
    await startSession(spy.id, 'user');
    const again = await open('prova', 20);
    later(20);
    expect((await hand({ ticket: again.ticket, answers: again.questions.map(key) })).score?.gained).toBe(0);
  });

  it('pays nothing for a round of chosen questions, in points or badges', async () => {
    jar.clear();
    await startSession((await person('Espiao Tres')).id, 'user');
    const ids = LOCAL_QUESTIONS.slice(0, 12).map(q => q.id).join(',');
    const r = (await (await getQuestions(new Request(`http://localhost/api/questions?source=revisao&count=12&ids=${ids}`))).json()) as { ticket: string; questions: Question[] };
    const receipts = await Promise.all(r.questions.map(async (q, i) => (await answer(r.ticket, i, key(q))).receipt));
    later(5);
    expect(await hand({ ticket: r.ticket, receipts })).toMatchObject({ correct: 12, score: { gained: 0, free: true, badges: expect.not.arrayContaining(['dez-seguidas']) } });
  });

  it('keeps the notebook of mistakes private and brings it back when due', async () => {
    const u = await person('Cola Tres');
    await startSession(u.id, 'user');
    const r = await open('treino', 3);
    const receipts = await Promise.all(r.questions.map(async (q, i) => (await answer(r.ticket, i, (key(q) + 1) % 5)).receipt));
    await hand({ ticket: r.ticket, receipts });
    const slips = (await getPlayer(u.id)).slips!;
    expect(Object.keys(slips).sort()).toEqual(r.questions.map(q => q.id).sort());
    expect(JSON.stringify(await ranking(await getPlayer(u.id)))).not.toMatch(/slips|local-/);
    const ask = () => getQuestions(new Request('http://localhost/api/questions?source=revisao&count=10'));
    expect((await ask()).status).toBe(404);
    later(24 * 60);
    expect(((await (await ask()).json()) as { questions: Question[] }).questions).toHaveLength(3);
  });

  it('loses nothing when two rounds end together', async () => {
    const u = await person('Giz Tres');
    const facts: RoundFacts = { mode: 'treino', total: 1, answered: 1, correct: 1, run: 1, inTime: false, hour: 12, byArea: {} };
    await Promise.all(Array.from({ length: 12 }, (_, i) => countRound(u.id, `p${i}`, facts, [{ id: `q${i}`, area: 'geral', right: true }], 9)));
    expect((await getPlayer(u.id)).hits).toBe(12);
    await Promise.all(Array.from({ length: 10 }, () => updateJSON<{ n: number }>('contador/x.json', c => ({ n: (c?.n ?? 0) + 1 }))));
    expect(await updateJSON<{ n: number }>('contador/x.json', c => c)).toEqual({ n: 10 });
  });
});

describe('weeks, months and ties in São Paulo time', () => {
  it('turns the day at midnight in São Paulo, not in UTC', () => {
    expect(dayOf(Date.parse('2026-12-28T02:59:59Z'))).toBe('2026-12-27');
    expect(dayOf(Date.parse('2026-12-28T03:00:00Z'))).toBe('2026-12-28');
  });
  it('starts the week on Monday, also across the year', () => {
    expect(periodStart('semana', '2026-12-27')).toBe('2026-12-21');
    expect(periodStart('semana', '2026-12-28')).toBe('2026-12-28');
    expect(periodStart('semana', '2027-01-02')).toBe('2026-12-28');
    const days = { '2026-12-27': 50, '2026-12-28': 30, '2027-01-01': 20 };
    expect(periodPoints(days, 'semana', '2027-01-02')).toBe(50);
    expect(periodPoints(days, 'mes', '2027-01-02')).toBe(20);
    expect(periodPoints(days, 'ano', '2026-12-31')).toBe(80);
  });
  it('keeps a streak alive until the end of the next day', () => {
    const days = { '2026-02-27': 0, '2026-02-28': 10, '2026-03-01': 10 };
    expect(streak(days, '2026-03-02')).toBe(3);
    expect(streak(days, '2026-03-03')).toBe(0);
  });
  it('shares the position in a tie', () => {
    const r = (nick: string, p: number): Runner => ({ nick, look: 'nerd', worn: null, points: { semana: p, mes: p, ano: p } });
    expect(place([r('Bia', 20), r('Ana', 20), r('Caio', 30), r('Davi', 5)], 'semana').map(p => [p.nick, p.position])).toEqual([['Caio', 1], ['Ana', 2], ['Bia', 2], ['Davi', 4]]);
  });
});

describe('profile', () => {
  it('is out of the ranking until the person turns it on, and out again after', async () => {
    const u = await person('Regua Um', false);
    const names = async () => (await ranking(null)).board.semana.map(p => p.nick);
    expect(await names()).not.toContain('Regua Um');
    await saveProfile(u, { open: true });
    expect(await names()).toContain('Regua Um');
    await saveProfile(u, { open: false });
    expect(await names()).not.toContain('Regua Um');
    expect(JSON.stringify(await ranking(await getPlayer(u.id)))).not.toMatch(/userId|example\.com|Pessoa/);
  });
  it('refuses taken, rude and revealing nicknames, and badges not earned', async () => {
    const u = await person();
    await person('Lápis Bom');
    expect(await saveProfile(u, { nick: 'lapis bom' })).toMatch(/já é de alguém/);
    expect(await saveProfile(u, { open: true })).toMatch(/apelido/);
    expect(await saveProfile(u, { nick: 'Estojo', worn: 'dez-seguidas' })).toMatch(/ganhou/);
    // "in" finds these on every object; a worn badge that does not exist would break the page for everyone.
    for (const worn of ['constructor', 'toString', '__proto__']) expect(await saveProfile(u, { nick: 'Estojo', worn })).toMatch(/ganhou/);
    expect(await saveProfile(u, { nick: 'Pessoa Teste' })).toMatch(/nome completo/);
    for (const bad of ['p0rn0', 'C4r4lh0', 'nanquim', 'a@b.com', 'ab', 'Bia 119999', 'M e r d a x', '<b>oi</b>', 'cᴀralho', 'øøø', 'Аna']) expect(nickProblem(bad)).not.toBeNull();
    for (const good of ['Computador', 'Aviador', 'Escuro 7', 'João', 'Pessoa', 'Disputa']) expect(nickProblem(good, { name: 'Pessoa Teste', email: 'x@y.z' })).toBeNull();
    for (let i = 0; i < 300; i++) expect(nickProblem(suggestNick())).toBeNull();
  });
  it('gives one nickname to one of two people asking together', async () => {
    const [a, b] = [await person(), await person()];
    const done = await Promise.all([saveProfile(a, { nick: 'Compasso' }), saveProfile(b, { nick: 'Compasso' })]);
    expect(done.filter(d => typeof d === 'string')).toHaveLength(1);
  });
});

describe('classes', () => {
  it('needs the code, ranks only members, and lets people leave and be removed', async () => {
    const [owner, bia, caio] = [await person('Dono'), await person('Bia', false), await person('Caio', false)];
    const c = await createClass(owner.id, 2);
    if (typeof c === 'string') throw new Error(c);
    expect(c.code).toMatch(/^[2-9a-z]{10}$/);
    expect(readCode(` ${c.code.slice(0, 5).toUpperCase()}-${c.code.slice(5)} `)).toBe(c.code);
    expect(readCode('../../admin')).toBeNull();
    await Promise.all([joinClass(bia.id, c), joinClass(caio.id, c)]);
    const people = async () => (await ranking(await getPlayer(owner.id), c.code)).board.semana.filter(p => !p.robot).map(p => p.nick).sort();
    expect(await people()).toEqual(['Bia', 'Caio', 'Dono']);

    jar.clear();
    const url = `http://localhost/api/ranking?turma=${c.code}`;
    expect((await getRanking(new Request(url))).status).toBe(404);
    await startSession((await person('Curioso')).id, 'user');
    expect((await getRanking(new Request(url))).status).toBe(404);

    await leaveClass(bia.id, c);
    expect(await removeMember(bia.id, c, 'Caio')).toBe(false);
    // Someone who never scored is still listed, so the owner can see and remove them.
    expect((await ranking(await getPlayer(owner.id), c.code)).members!.map(m => m.nick)).toContain('Caio');
    expect(await removeMember(owner.id, c, 'Caio')).toBe(true);
    expect((await ranking(await getPlayer(owner.id), c.code)).members!.map(m => m.nick)).not.toContain('Caio');
    expect(await people()).toEqual(['Dono']);
    expect(await joinClass(caio.id, c)).toMatch(/tirou você/);
    expect(typeof (await joinClass(bia.id, c))).toBe('object');
    await leaveClass(owner.id, c);
    expect(await getClass(c.code)).toBeNull();
    expect((await getPlayer(bia.id)).classes).toEqual([]);
  });
});

describe('challenges', () => {
  const questions = LOCAL_QUESTIONS.slice(0, 4);
  it('repeats the same questions, compares both and hides the answers until the end', async () => {
    const ana = await person('Ana Giz');
    await startSession(ana.id, 'user');
    const made = openRound({ uid: ana.id, mode: 'treino', label: 'Treino', questions });
    const round = readRound(made.ticket)!;
    expect((await newChallenge(post({ ticket: made.ticket, proof: '1111.AAAA' }))).status).toBe(410);
    const res = await newChallenge(post({ ticket: made.ticket, proof: proofOf(round, [0, 1, 2, null]) }));
    const { code } = (await res.json()) as { code: string };
    jar.clear();
    const ctx = { params: Promise.resolve({ code }) };
    expect((await seeChallenge(new Request('http://localhost'), ctx)).status).toBe(403);

    const play = (await (await getQuestions(new Request(`http://localhost/api/questions?source=desafio&code=${code}`))).json()) as { ticket: string; questions: Question[] };
    expect(play.questions.map(q => q.id)).toEqual(questions.map(q => q.id));
    expect(play.questions.every(q => q.correct === -1)).toBe(true);
    const receipts = await Promise.all(questions.map(async (q, i) => (await answer(play.ticket, i, q.correct)).receipt));
    const done = (await (await finish(post({ ticket: play.ticket, receipts, look: 'nerd' }))).json()) as { challenge: { pass: string; me: string; comparison: { by: { nick: string }; replies: { id: string; you: boolean; answers: number[] }[] } } };
    expect(done.challenge.comparison.by.nick).toBe('Ana Giz');
    expect(done.challenge.comparison.replies[0]).toMatchObject({ you: true, answers: questions.map(q => q.correct) });
    expect(JSON.stringify(done)).not.toContain(ana.id);
    expect((await reactTo(post({ reply: done.challenge.me, reaction: 2 }, { 'x-passe': done.challenge.pass }), ctx)).status).toBe(200);
    expect((await getPlayer(ana.id)).badges).toHaveProperty('turma-junta');

    await startSession(ana.id, 'user');
    const seen = (await (await seeChallenge(new Request('http://localhost'), ctx)).json()) as { comparison: { replies: { id: string | null; reaction: number }[] } };
    // The reply id belongs to who wrote it.
    expect(seen.comparison.replies[0]).toMatchObject({ id: null, reaction: 2 });
  });
});

describe('badges', () => {
  const base = { days: { '2026-12-21': 10 }, today: '2026-12-21', mended: 0, weak: [], areasThisWeek: [] };
  const round = (r: Partial<RoundFacts>): RoundFacts => ({ mode: 'treino', total: 10, answered: 10, correct: 5, run: 3, inTime: false, hour: 12, byArea: {}, ...r });
  it('follow their rules', () => {
    expect(earned({ ...base, round: round({}) })).toEqual([]);
    expect(earned({ ...base, round: round({ mode: 'prova' }) })).toEqual(['primeira-prova']);
    expect(earned({ ...base, round: round({ mode: 'prova', answered: 9 }) })).toEqual([]);
    expect(earned({ ...base, round: round({ mode: 'prova', total: 45, answered: 45, inTime: true }) })).toEqual(['primeira-prova', 'no-tempo']);
    expect(earned({ ...base, round: round({ run: 10 }) })).toEqual(['dez-seguidas']);
    expect(earned({ ...base, mended: 10, round: round({}) })).toEqual(['leu-a-explicacao']);
    expect(earned({ ...base, round: round({ hour: 6 }) })).toEqual(['antes-da-aula']);
    expect(earned({ ...base, round: round({ hour: 2 }) })).toEqual([]);
    expect(earned({ ...base, round: round({ mode: 'duelo', robot: { who: 'dificil', correct: 4 } }) })).toEqual(['venceu-nanquim']);
    expect(earned({ ...base, round: round({ mode: 'duelo', robot: { who: 'dificil', correct: 5 } }) })).toEqual([]);
    expect(earned({ ...base, weak: ['matematica'], round: round({ byArea: { matematica: { correct: 3, total: 4 } } }) })).toEqual(['virada']);
  });
  it('are given once', async () => {
    const u = await person();
    const facts = round({ run: 10 });
    expect((await countRound(u.id, 'b1', facts, [], 9)).badges).toEqual(['dez-seguidas']);
    expect((await countRound(u.id, 'b2', facts, [], 9)).badges).toEqual([]);
    await changePlayer(u.id, p => ({ ...p, rounds: [] }));
    expect(Object.keys((await getPlayer(u.id)).badges)).toEqual(['dez-seguidas']);
  });
});

describe('first admin', () => {
  const env = process.env as Record<string, string | undefined>;
  const before = env.NODE_ENV;
  const body = { username: 'gustavo', password: 'uma-senha-longa' };
  afterEach(() => {
    env.NODE_ENV = before;
    delete env.ADMIN_SETUP_CODE;
  });
  it('needs the setup code, and stays closed in production without one', async () => {
    env.NODE_ENV = 'production';
    expect((await setup(post(body))).status).toBe(503);
    env.ADMIN_SETUP_CODE = 'codigo-de-teste';
    expect((await setup(post(body))).status).toBe(403);
    expect((await setup(post({ ...body, code: 'codigo-de-testf' }))).status).toBe(403);
    expect((await setup(post({ ...body, code: 'codigo-de-teste' }))).status).toBe(201);
  });
});
