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
  type ScryptOptions,
} from 'node:crypto';
import { linkSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number, opts: ScryptOptions) => Promise<Buffer>;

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

/** The secret that comes with the place the site runs in. It also opens the store, so it should not be the one that seals the data. */
function platformSecret(): string {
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

const onPostgres = () => !!process.env.DATABASE_URL?.trim();

/**
 * A secret of its own for the data. Without it, everything works as before, with the platform's.
 * Postgres brings no secret that could take its place, so there it is required, on any machine: the
 * address of the real database can end up on a laptop too.
 */
function ownSecret(): string | null {
  const own = process.env.QM_SECRET?.trim();
  if (!own && onPostgres()) throw new Error('QM_SECRET is required with DATABASE_URL: 32 characters or more, and the same one always');
  if (own && own.length < 32) throw new Error('QM_SECRET needs at least 32 characters');
  return own || null;
}

/**
 * What sealed the data before QM_SECRET existed. QM_OLD_SECRET keeps it readable after
 * the store token is changed; "none" stops accepting it, once nothing old is left.
 */
function oldSecret(): string | null {
  const old = process.env.QM_OLD_SECRET?.trim();
  if (old) return old === 'none' ? null : old;
  // A database that began on Postgres has nothing from before.
  if (onPostgres() && !process.env.BLOB_READ_WRITE_TOKEN && !process.env.QM_DATA_DIR) return null;
  return platformSecret();
}

type Purpose = 'store' | 'session' | 'round';
/** The key in use, then the one from before, if it still counts. */
const keysFor = (purpose: Purpose): Buffer[] => {
  const own = ownSecret();
  return (own ? [own, oldSecret()] : [platformSecret()]).filter(s => s !== null).map(s => deriveKey(purpose, s));
};

const keyCache = new Map<string, Buffer>();
function deriveKey(purpose: Purpose, secret: string): Buffer {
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

/** Marks what was sealed with QM_SECRET. The dot never appears in base64url. */
const OWN = 's2.';

/** AES-256-GCM. Output: base64url(iv | tag | ciphertext). */
export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keysFor('store')[0], iv);
  const body = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return (ownSecret() ? OWN : '') + Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
}

/** Throws when the data was tampered with or encrypted with another key. */
export function decrypt(sealed: string): string {
  const own = sealed.startsWith(OWN);
  const secret = own ? ownSecret() : ownSecret() ? oldSecret() : platformSecret();
  if (!secret) throw new Error(own ? 'QM_SECRET is missing: this data was sealed with it' : 'sealed with a secret that is no longer accepted');
  const raw = Buffer.from(own ? sealed.slice(OWN.length) : sealed, 'base64url');
  if (raw.length < 28) throw new Error('sealed data too short');
  const decipher = createDecipheriv(
    'aes-256-gcm',
    deriveKey('store', secret),
    raw.subarray(0, 12)
  );
  decipher.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([
    decipher.update(raw.subarray(28)),
    decipher.final(),
  ]).toString('utf8');
}

/** One of the settings OWASP recommends for scrypt: 32 MB and three passes. Kept inside the hash, so it can grow later. */
const COST = '32768.8.3';
/** Node's default, in hashes from before the cost was written down. */
const OLD_COST = '16384.8.1';

const stretch = (password: string, salt: Buffer, length: number, cost: string) => {
  const [N, r, p] = cost.split('.').map(Number);
  return scrypt(password.normalize('NFKC'), salt, length, { N, r, p, maxmem: 256 * N * r });
};

/** For an account that does not exist: checking it takes as long as a real one. */
export const DUMMY_HASH = `scrypt$${COST}$${'A'.repeat(22)}$${'A'.repeat(86)}`;
export const isOldHash = (stored: string) => stored.split('$')[1] !== COST;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await stretch(password, salt, 64, COST);
  return `scrypt$${COST}$${salt.toString('base64url')}$${hash.toString('base64url')}`;
}

export async function verifyPassword(
  password: string,
  stored: string
): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length === 3) parts.splice(1, 0, OLD_COST);
  const [kind, cost, saltB64, hashB64] = parts;
  if (kind !== 'scrypt' || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, 'base64url');
  const actual = await stretch(password, Buffer.from(saltB64, 'base64url'), expected.length, cost);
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
  const mac = createHmac('sha256', keysFor('session')[0])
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
  const given = Buffer.from(mac, 'base64url');
  const signed = keysFor('session').some(key => {
    const expected = createHmac('sha256', key).update(body).digest();
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
  if (!signed) return null;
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

/** Short proof that the server said `text`: the one made now, then the one from before QM_SECRET. */
export const stamps = (text: string) => keysFor('round').map(key => createHmac('sha256', key).update(text).digest('base64url').slice(0, 27));
export const stamp = (text: string) => stamps(text)[0];
export const stampOk = (text: string, given: string) => stamps(text).some(s => sameSecret(s, given));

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
