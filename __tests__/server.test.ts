import { mkdtempSync, readFileSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { decrypt, encrypt, hashPassword, signSession, verifyPassword, verifySession } from '@/lib/server/crypto';
import { del, getJSON, list, putJSON } from '@/lib/server/store';
import { adminExists, checkAdminLogin, checkLogin, createAdmin, createUser } from '@/lib/server/auth';
import { canView, saveQuiz, getQuiz, listApproved, listPending, setStatus } from '@/lib/server/quizzes';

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
    const exp = Math.floor(Date.now() / 1000) + 60;
    const t = signSession({ sub: 'u1', role: 'user', exp });
    expect(verifySession(t)).toEqual({ sub: 'u1', role: 'user', exp });
    const forged = Buffer.from(JSON.stringify({ sub: 'u1', role: 'admin', exp })).toString('base64url') + '.' + t.split('.')[1];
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

describe('quizzes', () => {
  const input = {
    title: 'Revisão de frações',
    description: '',
    subject: 'Matemática',
    visibility: 'private' as const,
    questions: [0, 1, 2].map(i => ({ prompt: `Quanto é ${i} + 1?`, alternatives: ['1', '2', '3'], correct: i, explanation: '' })),
  };
  it('is private by default and needs moderation to be listed', async () => {
    const q = await saveQuiz(input, { id: 'owner1', name: 'Ana' });
    expect(canView(q, { userId: 'someone', admin: false })).toBe(false);
    expect(canView(q, { userId: 'owner1', admin: false })).toBe(true);
    const pub = await saveQuiz({ ...input, visibility: 'public' }, { id: 'owner1', name: 'Ana' }, q);
    expect(pub.status).toBe('pending');
    expect((await listPending()).map(x => x.id)).toContain(q.id);
    expect(await listApproved()).toHaveLength(0);
    await setStatus(pub, 'approved');
    expect((await listApproved()).map(x => x.id)).toEqual([q.id]);
    expect((await getQuiz(q.id))!.status).toBe('approved');
    // Editing sends it back to the queue.
    await saveQuiz({ ...input, visibility: 'public', title: 'Novo título' }, { id: 'owner1', name: 'Ana' }, (await getQuiz(q.id))!);
    expect(await listApproved()).toHaveLength(0);
  });
});
