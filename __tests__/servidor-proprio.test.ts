/** @jest-environment node */
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const before = { ...process.env };
let dir: string;
const fresh = async () => {
  jest.resetModules();
  return { ...(await import('@/lib/server/crypto')), ...(await import('@/lib/server/limits')) };
};

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'qm-'));
  process.env = { ...before, NODE_ENV: 'production', QM_DATA_DIR: dir };
  delete process.env.BLOB_READ_WRITE_TOKEN;
  delete process.env.VERCEL;
});
afterEach(() => {
  process.env = before;
  rmSync(dir, { recursive: true, force: true });
});

test('a server with its own disk draws one secret and keeps it after a restart', async () => {
  const sealed = (await fresh()).encrypt('oi');
  expect(readdirSync(dir)).toEqual(['.secret']);
  const secret = readFileSync(path.join(dir, '.secret'), 'utf8');
  expect(secret.length).toBeGreaterThanOrEqual(48);
  expect((await fresh()).decrypt(sealed)).toBe('oi');
  expect(readFileSync(path.join(dir, '.secret'), 'utf8')).toBe(secret);
});

test('what was sealed with the development secret does not open there', async () => {
  delete process.env.QM_DATA_DIR;
  const sealed = (await fresh()).encrypt('oi');
  process.env.QM_DATA_DIR = dir;
  const { decrypt } = await fresh();
  expect(() => decrypt(sealed)).toThrow();
});

test('on Railway it refuses to run without a data folder', async () => {
  delete process.env.QM_DATA_DIR;
  process.env.RAILWAY_ENVIRONMENT_ID = 'x';
  const { encrypt } = await fresh();
  expect(() => encrypt('oi')).toThrow('QM_DATA_DIR');
});

test('the address of the visitor comes from x-real-ip on Railway and from nowhere on an unknown host', async () => {
  const { clientIp } = await fresh();
  const req = new Request('http://x', { headers: { 'x-real-ip': '1.2.3.4', 'x-forwarded-for': '9.9.9.9' } });
  expect(clientIp(req)).toBe('local');
  process.env.RAILWAY_ENVIRONMENT_ID = 'x';
  expect(clientIp(req)).toBe('1.2.3.4');
});
