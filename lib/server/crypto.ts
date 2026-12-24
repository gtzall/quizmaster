import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  hkdfSync,
  randomBytes,
  randomInt,
  scrypt as scryptCb,
  timingSafeEqual,
} from 'node:crypto';
import { linkSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCb) as (
  pw: string,
  salt: Buffer,
  len: number
) => Promise<Buffer>;

/**
 * On a server with its own disk (QM_DATA_DIR on a volume) the secret is drawn once
 * and stays beside the data. Written aside and linked, so two processes starting
 * together end up with the same one.
 */
let diskSecret: { dir: string; secret: string } | null = null;
function secretOnDisk(dir: string): string {
  if (diskSecret?.dir === dir) return diskSecret.secret;
  const file = path.join(dir, '.secret');
  const aside = `${file}.${randomBytes(8).toString('hex')}`;
  mkdirSync(dir, { recursive: true });
  try {
    writeFileSync(aside, randomBytes(48).toString('base64url'), { mode: 0o600, flag: 'wx' });
    linkSync(aside, file);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
  } finally {
    rmSync(aside, { force: true });
  }
  const secret = readFileSync(file, 'utf8').trim();
  if (secret.length < 32) throw new Error('the secret in QM_DATA_DIR is damaged');
  diskSecret = { dir, secret };
  return secret;
}

function rootSecret(): string {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (token) return token;
  if (process.env.NODE_ENV === 'production' && process.env.VERCEL) {
    throw new Error('BLOB_READ_WRITE_TOKEN is required in production');
  }
  if (process.env.QM_DATA_DIR) return secretOnDisk(process.env.QM_DATA_DIR);
  if (process.env.RAILWAY_ENVIRONMENT_ID && process.env.NODE_ENV === 'production') throw new Error('QM_DATA_DIR is required in production');
  // Local development and tests only: data lives in the gitignored .data/ folder.
  return 'quizmaster-local-dev-secret';
}

const keyCache = new Map<string, Buffer>();
export function deriveKey(purpose: 'store' | 'session' | 'round'): Buffer {
  const secret = rootSecret();
  const id = `${purpose}:${secret}`;
  let key = keyCache.get(id);
  if (!key) {
    key = Buffer.from(
      hkdfSync('sha256', secret, 'quizmaster-v2', `quizmaster:${purpose}`, 32)
    );
    keyCache.set(id, key);
  }
  return key;
}

/** AES-256-GCM. Output: base64url(iv | tag | ciphertext). */
export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', deriveKey('store'), iv);
  const body = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
}

/** Throws when the data was tampered with or encrypted with another key. */
export function decrypt(sealed: string): string {
  const raw = Buffer.from(sealed, 'base64url');
  if (raw.length < 28) throw new Error('sealed data too short');
  const decipher = createDecipheriv(
    'aes-256-gcm',
    deriveKey('store'),
    raw.subarray(0, 12)
  );
  decipher.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([
    decipher.update(raw.subarray(28)),
    decipher.final(),
  ]).toString('utf8');
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password.normalize('NFKC'), salt, 64);
  return `scrypt$${salt.toString('base64url')}$${hash.toString('base64url')}`;
}

export async function verifyPassword(
  password: string,
  stored: string
): Promise<boolean> {
  const [kind, saltB64, hashB64] = stored.split('$');
  if (kind !== 'scrypt' || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, 'base64url');
  const actual = await scrypt(
    password.normalize('NFKC'),
    Buffer.from(saltB64, 'base64url'),
    expected.length
  );
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export interface SessionPayload {
  /** Id of the session record, so logout can revoke it. */
  sid: string;
  sub: string;
  role: 'user' | 'admin';
  exp: number;
}

export const SESSION_TTL_S = 60 * 60 * 24 * 7;

export function signSession(payload: SessionPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const mac = createHmac('sha256', deriveKey('session'))
    .update(body)
    .digest('base64url');
  return `${body}.${mac}`;
}

export function verifySession(
  token: string | undefined,
  now = Date.now()
): SessionPayload | null {
  if (!token) return null;
  const [body, mac] = token.split('.');
  if (!body || !mac) return null;
  const expected = createHmac('sha256', deriveKey('session'))
    .update(body)
    .digest();
  const given = Buffer.from(mac, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected))
    return null;
  try {
    const p = JSON.parse(
      Buffer.from(body, 'base64url').toString('utf8')
    ) as Partial<SessionPayload>;
    if (
      typeof p.sid !== 'string' ||
      !/^[A-Za-z0-9_-]{16,64}$/.test(p.sid) ||
      typeof p.sub !== 'string' ||
      (p.role !== 'user' && p.role !== 'admin') ||
      typeof p.exp !== 'number'
    )
      return null;
    if (p.exp * 1000 < now) return null;
    return { sid: p.sid, sub: p.sub, role: p.role, exp: p.exp };
  } catch {
    return null;
  }
}

/** Short proof that the server said `text`. */
export const stamp = (text: string) =>
  createHmac('sha256', deriveKey('round')).update(text).digest('base64url').slice(0, 27);

/** Compares two strings of any length without telling how much of them matched. */
export function sameSecret(a: string, b: string): boolean {
  const digest = (s: string) => createHash('sha256').update(s).digest();
  return timingSafeEqual(digest(a), digest(b));
}

// No 0/o, 1/l/i: codes get read out loud and copied by hand. 31^10 is about 8 x 10^14.
const ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';
export const newCode = (length = 10) => Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');

export function newId(bytes = 12): string {
  return randomBytes(bytes).toString('base64url');
}
