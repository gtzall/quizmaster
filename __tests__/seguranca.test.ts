/** @jest-environment node */
import { randomBytes, scryptSync } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { senhaFraca } from '@/lib/senha';

jest.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined, set: () => undefined, delete: () => undefined }) }));

const before = { ...process.env };
let dir: string;
/** Another server: nothing in memory, the same data. */
const server = async (env: Record<string, string> = {}) => {
  process.env = { ...before, NODE_ENV: 'test', QM_DATA_DIR: dir, ...env };
  if (!env.BLOB_READ_WRITE_TOKEN) delete process.env.BLOB_READ_WRITE_TOKEN;
  jest.resetModules();
  return { ...(await import('@/lib/server/crypto')), ...(await import('@/lib/server/auth')), ...(await import('@/lib/server/limits')), ...(await import('@/lib/server/store')), ...(await import('@/lib/server/challenges')) };
};
const OWN = { QM_SECRET: 'x'.repeat(16) + 'segredo-proprio-de-teste' };

beforeEach(() => { dir = mkdtempSync(path.join(tmpdir(), 'qm-')); });
afterEach(() => { process.env = before; rmSync(dir, { recursive: true, force: true }); });

describe('a secret of its own for the data', () => {
  test('turning it on keeps accounts, recovery codes, sessions and challenge passes', async () => {
    let s = await server();
    const u = await s.createUser('Ana', 'ana@example.com', 'tres palavras juntas');
    if (u === 'taken') throw new Error('taken');
    const [code] = await s.freshCodes(u.id);
    const pass = s.passFor('abc');
    const token = s.signSession({ sid: 's'.repeat(32), sub: u.id, role: 'user', exp: Math.floor(Date.now() / 1000) + 60 });
    s = await server(OWN);
    expect((await s.checkLogin('ana@example.com', 'tres palavras juntas'))?.name).toBe('Ana');
    expect(s.verifySession(token)?.sub).toBe(u.id);
    expect(s.passOk('abc', pass)).toBe(true);
    expect(s.passOk('outro', pass)).toBe(false);
    expect((await s.resetPassword('ana@example.com', code, 'outras palavras juntas'))?.codes).toHaveLength(5);
    expect(await s.resetPassword('ana@example.com', code, 'mais palavras juntas')).toBeNull();
  });

  test('with the store token alone, new data does not open', async () => {
    const token = { BLOB_READ_WRITE_TOKEN: 'token-that-leaked' };
    const sealed = (await server({ ...token, ...OWN })).encrypt('oi');
    expect((await server({ BLOB_READ_WRITE_TOKEN: 'another-token', ...OWN })).decrypt(sealed)).toBe('oi');
    const thief = await server(token);
    expect(() => thief.decrypt(sealed)).toThrow('QM_SECRET');
    expect(() => thief.decrypt(sealed.slice(3))).toThrow();
  });

  test('after the token changes, the old one still opens what came before, until it is refused', async () => {
    const old = (await server({ BLOB_READ_WRITE_TOKEN: 'token-1' })).encrypt('oi');
    const now = { BLOB_READ_WRITE_TOKEN: 'token-2', ...OWN };
    expect((await server({ ...now, QM_OLD_SECRET: 'token-1' })).decrypt(old)).toBe('oi');
    const closed = await server({ ...now, QM_OLD_SECRET: 'none' });
    expect(() => closed.decrypt(old)).toThrow('no longer accepted');
    expect(closed.decrypt(closed.encrypt('novo'))).toBe('novo');
  });

  test('a short one is refused', async () => {
    const s = await server({ QM_SECRET: 'curta' });
    expect(() => s.encrypt('oi')).toThrow('32');
  });
});

test('a hash from before gets stronger at the next right password, and only then', async () => {
  const s = await server();
  const u = await s.createUser('Bia', 'bia@example.com', 'x');
  if (u === 'taken') throw new Error('taken');
  const salt = randomBytes(16);
  const old = `scrypt$${salt.toString('base64url')}$${scryptSync('senha da bia', salt, 64).toString('base64url')}`;
  await s.putJSON(`users/${u.id}.json`, { ...u, passwordHash: old });
  expect(await s.checkLogin('bia@example.com', 'errada')).toBeNull();
  expect((await s.getUser(u.id))?.passwordHash).toBe(old);
  expect(await s.checkLogin('bia@example.com', 'senha da bia')).not.toBeNull();
  expect((await s.getUser(u.id))?.passwordHash).toMatch(/^scrypt\$32768\.8\.3\$/);
  expect(await s.checkLogin('bia@example.com', 'senha da bia')).not.toBeNull();
  expect(await s.checkLogin('bia@example.com', 'errada')).toBeNull();
});

describe('wrong guesses counted across servers', () => {
  test('one address stops, the owner somewhere else does not, and the time runs out', async () => {
    let s = await server();
    for (let i = 0; i < 20; i++) {
      if (i % 5 === 0) s = await server();
      expect(await s.tooManyFailures('login:a@a.com', '1.1.1.1')).toBeNull();
      await s.countFailure('login:a@a.com', '1.1.1.1');
    }
    s = await server();
    expect((await s.tooManyFailures('login:a@a.com', '1.1.1.1'))?.status).toBe(429);
    expect(await s.tooManyFailures('login:a@a.com', '2.2.2.2')).toBeNull();
    expect(await s.tooManyFailures('login:b@b.com', '1.1.1.1')).toBeNull();
    const clock = jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 3601_000);
    expect(await s.tooManyFailures('login:a@a.com', '1.1.1.1')).toBeNull();
    clock.mockRestore();
  });
  test('many addresses on one account stop too, and no address is kept', async () => {
    const s = await server();
    for (let i = 0; i < 100; i++) await s.countFailure('login:a@a.com', `10.0.0.${i}`);
    expect((await s.tooManyFailures('login:a@a.com', '9.9.9.9'))?.status).toBe(429);
    const [key] = await s.list('tentativas/');
    expect(s.decrypt(readFileSync(path.join(dir, key), 'utf8'))).not.toContain('10.0.0.');
  });
});

describe('weak passwords', () => {
  test.each(['12345678', '11111111', 'aaaaaaaa', '01022008', 'senha123', 'Senha@2026', 's3nh4123', 'password1', 'P@ssw0rd', 'qwertyuiop', 'flamengo10', 'enem2026!', 'minhasenha', '123mudar', 'marina2008', 'mari.souza1'])('%s is refused', p => {
    expect(senhaFraca(p, ['Marina Souza', 'mari.souza@example.com'])).not.toBeNull();
  });
  test.each(['cavalo azul na janela', 'tres-palavras-juntas', 'Kj8#mQ2pLx', 'marina gosta de trem', '735190284613', 'jacaré78bigode'])('%s is taken', p => {
    expect(senhaFraca(p, ['Marina Souza', 'mari.souza@example.com'])).toBeNull();
  });
});
