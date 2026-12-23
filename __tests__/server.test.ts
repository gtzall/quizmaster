const jar = new Map<string, string>();
jest.mock('next/headers', () => ({
  cookies: async () => ({
    get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined),
    set: (k: string, v: string) => void jar.set(k, v),
    delete: (k: string) => void jar.delete(k),
  }),
}));
jest.mock('next/cache', () => ({ unstable_cache: (f: () => unknown) => f, revalidateTag: () => undefined }));

import { mkdtempSync, readFileSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { decrypt, encrypt, hashPassword, signSession, verifyPassword, verifySession } from '@/lib/server/crypto';
import { del, getJSON, list, putJSON } from '@/lib/server/store';
import { ADMIN_COOKIE, adminExists, checkAdminLogin, checkLogin, createAdmin, createUser, currentUser, endSession, getUser, isAdmin, startSession, USER_COOKIE } from '@/lib/server/auth';
import { clientIp, loginOk, takeTurn } from '@/lib/server/limits';
import { POST as login } from '@/app/api/auth/login/route';
import { POST as adminLogin } from '@/app/api/admin/login/route';
import { DELETE as leave, GET as myData } from '@/app/api/auth/conta/route';
import { POST as recover } from '@/app/api/auth/recuperar/route';
import { POST as signup } from '@/app/api/auth/signup/route';
import { createClass, getClass, joinClass } from '@/lib/server/classes';
import { getPlayer, ranking, saveProfile } from '@/lib/server/players';
import { GET as readQuiz } from '@/app/api/quizzes/[id]/route';
import { canView, doubtfulKeys, saveQuiz, getQuiz, listApproved, listPending, setStatus, signQuizzes } from '@/lib/server/quizzes';

let dir: string;
beforeAll(() => {
  delete process.env.BLOB_READ_WRITE_TOKEN;
  dir = mkdtempSync(path.join(tmpdir(), 'qm-'));
  process.env.QM_DATA_DIR = dir;
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('store crypto', () => {
  it('round-trips and uses a fresh IV each time', () => {
    const a = encrypt('segredo');
    expect(decrypt(a)).toBe('segredo');
    expect(encrypt('segredo')).not.toBe(a);
  });
  it('detects tampering', () => {
    const sealed = Buffer.from(encrypt('{"role":"user"}'), 'base64url');
    sealed[sealed.length - 1] ^= 1;
    expect(() => decrypt(sealed.toString('base64url'))).toThrow();
  });
  it('writes only ciphertext to disk and honours createOnly', async () => {
    await putJSON('users/test.json', { email: 'ana@example.com' });
    expect(readFileSync(path.join(dir, 'users', 'test.json'), 'utf8')).not.toContain('ana@');
    expect(await getJSON('users/test.json')).toEqual({ email: 'ana@example.com' });
    expect(await putJSON('users/test.json', {}, { createOnly: true })).toBe(false);
    expect(await list('users/')).toContain('users/test.json');
    await del('users/test.json');
    expect(await getJSON('users/test.json')).toBeNull();
  });
  it('rejects traversal keys', async () => {
    await expect(getJSON('../etc/passwd.json')).rejects.toThrow();
    await expect(putJSON('users/%2e%2e.json', {})).rejects.toThrow();
    await expect(list('../')).rejects.toThrow();
  });
});

describe('auth', () => {
  it('hashes passwords with salt and verifies', async () => {
    const h1 = await hashPassword('correct horse');
    expect(h1).not.toBe(await hashPassword('correct horse'));
    expect(await verifyPassword('correct horse', h1)).toBe(true);
    expect(await verifyPassword('wrong', h1)).toBe(false);
  });
  it('signs sessions and rejects forged or expired ones', () => {
    const sid = 's'.repeat(32);
    const exp = Math.floor(Date.now() / 1000) + 60;
    const t = signSession({ sid, sub: 'u1', role: 'user', exp });
    expect(verifySession(t)).toEqual({ sid, sub: 'u1', role: 'user', exp });
    const forged = Buffer.from(JSON.stringify({ sid, sub: 'u1', role: 'admin', exp })).toString('base64url') + '.' + t.split('.')[1];
    expect(verifySession(forged)).toBeNull();
    expect(verifySession(t, (exp + 1) * 1000)).toBeNull();
    expect(verifySession('garbage')).toBeNull();
  });
  it('creates users with unique emails and checks logins', async () => {
    const u = await createUser('Ana', 'Ana@Example.com', 'senha-forte-1');
    expect(u).not.toBe('taken');
    expect(await createUser('Outra', 'ana@example.com ', 'x'.repeat(10))).toBe('taken');
    expect((await checkLogin('ana@example.com', 'senha-forte-1'))?.name).toBe('Ana');
    expect(await checkLogin('ana@example.com', 'errada')).toBeNull();
    expect(await checkLogin('ninguem@example.com', 'senha-forte-1')).toBeNull();
    const files = readdirSync(path.join(dir, 'users')).map(f => readFileSync(path.join(dir, 'users', f), 'utf8')).join('');
    expect(files).not.toContain('Ana');
  });
  it('allows exactly one admin', async () => {
    expect(await adminExists()).toBe(false);
    expect(await createAdmin('gustavo', 'uma-senha-longa')).toBe(true);
    expect(await createAdmin('intruso', 'outra-senha-longa')).toBe(false);
    expect(await checkAdminLogin('gustavo', 'uma-senha-longa')).toBe(true);
    expect(await checkAdminLogin('intruso', 'outra-senha-longa')).toBe(false);
  });
});

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('http://localhost/api', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });

describe('login throttle', () => {
  it('lets the owner in after a burst of wrong passwords', async () => {
    await createUser('Bia', 'bia@example.com', 'senha-da-bia');
    for (let i = 0; i < 9; i++) expect((await login(post({ email: 'bia@example.com', password: 'nope' + i }))).status).toBe(401);
    expect((await login(post({ email: 'bia@example.com', password: 'senha-da-bia' }))).status).toBe(200);
  }, 15_000);

  it('never blocks the admin for logging in correctly', async () => {
    for (let i = 0; i < 8; i++) expect((await adminLogin(post({ username: 'gustavo', password: 'uma-senha-longa' }))).status).toBe(200);
  }, 15_000);

  it('slows guessing down until it answers 429, also in parallel', () => {
    const turns = Array.from({ length: 40 }, () => takeTurn('flood', 8));
    expect(turns.filter(t => t.ok).length).toBeLessThan(18);
    expect(turns[39].ok).toBe(false);
    loginOk('flood');
    expect(takeTurn('flood', 8)).toEqual({ ok: true, waitMs: 0 });
  });

  it('ignores a forwarded address the client can write', () => {
    const spoofed = post({}, { 'x-forwarded-for': '10.0.0.9' });
    expect(clientIp(spoofed)).toBe('local');
    process.env.VERCEL = '1';
    expect(clientIp(spoofed)).toBe('local');
    expect(clientIp(post({}, { 'x-vercel-forwarded-for': '203.0.113.7', 'x-forwarded-for': '10.0.0.9' }))).toBe('203.0.113.7');
    delete process.env.VERCEL;
  });
});

describe('sessions', () => {
  it('stop working at logout, even for a copied cookie', async () => {
    const u = await createUser('Caio', 'caio@example.com', 'senha-do-caio');
    if (u === 'taken') throw new Error('unexpected');
    await startSession(u.id, 'user');
    const copied = jar.get(USER_COOKIE)!;
    expect((await currentUser())?.id).toBe(u.id);
    await endSession('user');
    jar.set(USER_COOKIE, copied);
    expect(await currentUser()).toBeNull();
  });

  it('tie the admin to the admin record', async () => {
    await startSession('admin', 'admin');
    expect(await isAdmin()).toBe(true);
    const record = await getJSON<object>('admin/account.json');
    await putJSON('admin/account.json', { ...record, createdAt: '2020-01-01T00:00:00.000Z' });
    expect(await isAdmin()).toBe(false);
    await putJSON('admin/account.json', record);
    // A user token in the admin cookie gets nothing.
    await startSession('someone-else', 'user');
    jar.set(ADMIN_COOKIE, jar.get(USER_COOKIE)!);
    expect(await isAdmin()).toBe(false);
    jar.clear();
  });
});

describe('recovery and goodbye', () => {
  const ask = async (body: unknown) => {
    const res = await recover(post(body));
    return { status: res.status, body: (await res.json()) as { left?: number; error?: string } };
  };
  it('gives a new password for a code, once, and ends the open sessions', async () => {
    jar.clear();
    const made = (await (await signup(post({ name: 'Duda', email: 'duda@example.com', password: 'senha-antiga' }))).json()) as { codes: string[] };
    expect(made.codes).toHaveLength(6);
    expect(new Set(made.codes).size).toBe(6);
    const u = (await currentUser())!;
    expect(JSON.stringify(u)).not.toContain(made.codes[0]);
    const old = jar.get(USER_COOKIE)!;
    expect((await ask({ email: 'duda@example.com', code: 'aaaa-bbbb-cccc', password: 'senha-nova-1' })).status).toBe(401);
    expect((await ask({ email: 'ninguem@example.com', code: made.codes[0], password: 'senha-nova-1' })).status).toBe(401);
    jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 5000);
    const typed = made.codes[0].toUpperCase().replaceAll('-', ' ');
    expect(await ask({ email: 'Duda@example.com', code: typed, password: 'senha-nova-1' })).toMatchObject({ status: 200, body: { left: 5 } });
    expect((await currentUser())?.id).toBe(u.id);
    jar.set(USER_COOKIE, old);
    expect(await currentUser()).toBeNull();
    expect(await checkLogin('duda@example.com', 'senha-antiga')).toBeNull();
    expect((await checkLogin('duda@example.com', 'senha-nova-1'))?.id).toBe(u.id);
    expect((await ask({ email: 'duda@example.com', code: made.codes[0], password: 'senha-nova-2' })).status).toBe(401);
    jest.restoreAllMocks();
  });

  it('erases the account, its classes, quizzes, nickname and traces, and leaves the others alone', async () => {
    const [ana, bia] = await Promise.all(['ana2', 'bia2'].map(n => createUser('Fulana ' + n, n + '@example.com', 'senha-de-teste')));
    if (ana === 'taken' || bia === 'taken') throw new Error('unexpected');
    await saveProfile(ana, { nick: 'Vai Embora', open: true });
    await saveProfile(bia, { nick: 'Fica Aqui', open: true });
    const [hers, other] = [await createClass(ana.id, 1), await createClass(bia.id, 2)];
    if (typeof hers === 'string' || typeof other === 'string') throw new Error('unexpected');
    await joinClass(ana.id, other);
    await joinClass(bia.id, hers);
    await saveQuiz({ title: 'Quiz que some', description: '', subject: 'Artes', visibility: 'public', questions: [] }, { id: ana.id, nick: 'Vai Embora' });
    await putJSON('desafios/abcdefghjk.json', { code: 'abcdefghjk', questions: [], answers: [], by: { userId: ana.id, nick: 'Vai Embora', look: 'nerd' }, createdAt: new Date().toISOString() });
    await putJSON(`desafio-respostas/zzzzzzzzzz/${ana.id}.json`, { id: ana.id, nick: 'Vai Embora' });

    jar.clear();
    await startSession(ana.id, 'user');
    const mine = await (await myData()).text();
    expect(mine).toContain('ana2@example.com');
    expect(mine).not.toMatch(/scrypt|codes|bia2/);
    const bye = (password: string) => leave(new Request('http://localhost/api', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password }) }));
    expect((await bye('errada')).status).toBe(403);
    expect(await getUser(ana.id)).not.toBeNull();
    expect((await bye('senha-de-teste')).status).toBe(200);

    const records = await Promise.all((await list('')).map(async k => k + JSON.stringify(await getJSON(k))));
    // Only the session records of other devices could name the id, and they open nothing.
    expect(records.filter(r => (r.includes(ana.id) || /Vai Embora|vaiembora|ana2/.test(r)) && !r.startsWith('sessions/'))).toEqual([]);
    expect(await getClass(hers.code)).toBeNull();
    expect((await getPlayer(bia.id)).classes).toEqual([other.code]);
    expect((await ranking(null)).board.semana.map(p => p.nick)).toEqual(expect.arrayContaining(['Fica Aqui']));
    expect(typeof (await createUser('Outra', 'ana2@example.com', 'senha-de-teste'))).toBe('object');
  });
});

describe('quizzes', () => {
  const input = {
    title: 'Revisão de frações',
    description: '',
    subject: 'Matemática',
    visibility: 'private' as const,
    questions: [0, 1, 2].map(i => ({ prompt: `Quanto é ${i} + 1?`, alternatives: ['1', '2', '3'], correct: i, explanation: '' })),
  };
  it('is private by default and needs moderation to be listed', async () => {
    const q = await saveQuiz(input, { id: 'owner1', nick: 'Ana' });
    expect(canView(q, { userId: 'someone', admin: false })).toBe(false);
    expect(canView(q, { userId: 'owner1', admin: false })).toBe(true);
    const pub = await saveQuiz({ ...input, visibility: 'public' }, { id: 'owner1', nick: 'Ana' }, q);
    expect(pub.status).toBe('pending');
    expect((await listPending()).map(x => x.id)).toContain(q.id);
    expect(await listApproved()).toHaveLength(0);
    await setStatus(pub, 'approved');
    expect((await listApproved()).map(x => x.id)).toEqual([q.id]);
    expect((await getQuiz(q.id))!.status).toBe('approved');
    // Editing sends it back to the queue.
    await saveQuiz({ ...input, visibility: 'public', title: 'Novo título' }, { id: 'owner1', nick: 'Ana' }, (await getQuiz(q.id))!);
    expect(await listApproved()).toHaveLength(0);
  });
  it('points out keys saved by the old editor that may be wrong, until the quiz is saved again', async () => {
    const owner = { id: 'owner4', nick: null };
    const q = await saveQuiz(input, owner);
    expect(doubtfulKeys(q)).toEqual([]);
    const old = { ...q, keyed: undefined };
    expect(doubtfulKeys(old)).toEqual([2, 3]);
    expect(doubtfulKeys(await saveQuiz(input, owner, old))).toEqual([]);
  });
  it('swaps the account name of an old record for the nickname, in the answer and in the store', async () => {
    const q = await saveQuiz({ ...input, visibility: 'link' }, { id: 'owner3', nick: null });
    await putJSON(`quizzes/${q.id}.json`, { ...q, by: undefined, ownerName: 'Marina Souza' });
    await putJSON('jogadores/owner3.json', { userId: 'owner3', nick: 'Coruja', look: 'nerd' });
    const res = await readQuiz(new Request('http://localhost'), { params: Promise.resolve({ id: q.id }) });
    const text = await res.text();
    expect(text).toContain('Coruja');
    expect(text).not.toMatch(/Marina|owner3/);
    expect(JSON.stringify(await getJSON(`quizzes/${q.id}.json`))).not.toContain('Marina');
    await signQuizzes('owner3', 'Cometa');
    expect((await getQuiz(q.id))?.by).toBe('Cometa');
  });
  it('closes a rejected quiz to strangers until it is approved', async () => {
    const owner = { id: 'owner2', nick: 'Davi' };
    const q = await setStatus(await saveQuiz({ ...input, visibility: 'public' }, owner), 'rejected');
    const stranger = { userId: 'someone', admin: false };
    expect(canView(q, stranger)).toBe(false);
    expect((await readQuiz(new Request('http://localhost'), { params: Promise.resolve({ id: q.id }) })).status).toBe(404);
    expect(canView(q, { userId: 'owner2', admin: false })).toBe(true);
    // Saving it again, as link-only or public, does not reopen it.
    const asLink = await saveQuiz({ ...input, visibility: 'link' }, owner, q);
    expect(canView(asLink, stranger)).toBe(false);
    const again = await saveQuiz({ ...input, visibility: 'public' }, owner, asLink);
    expect(canView(again, stranger)).toBe(false);
    expect(canView(await setStatus(again, 'approved'), stranger)).toBe(true);
  });
});
