import { createHash } from 'node:crypto';
import { cookies } from 'next/headers';
import {
  DUMMY_HASH,
  hashPassword,
  isOldHash,
  newCode,
  newId,
  SESSION_TTL_S,
  signSession,
  stamps,
  verifyPassword,
  verifySession,
  type SessionPayload,
} from './crypto';
import { del, getJSON, putJSON, updateJSON } from './store';

export const USER_COOKIE = 'qm_session';
export const ADMIN_COOKIE = 'qm_admin';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
  /** Hashes of the recovery codes not used yet. The codes themselves are never kept. */
  codes?: string[];
  /** When the password was last recovered, in seconds. Sessions older than this are dead. */
  since?: number;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
}

interface AdminRecord {
  username: string;
  passwordHash: string;
  createdAt: string;
}

const emailKey = (email: string) =>
  `emails/${createHash('sha256').update(email.trim().toLowerCase()).digest('hex')}.json`;
const userKey = (id: string) => `users/${id}.json`;
const ADMIN_KEY = 'admin/account.json';

export const toPublic = (u: UserRecord): PublicUser => ({
  id: u.id,
  name: u.name,
  email: u.email,
});

export async function createUser(
  name: string,
  email: string,
  password: string
): Promise<UserRecord | 'taken'> {
  const id = newId();
  const normalised = email.trim().toLowerCase();
  // createOnly makes the email index the uniqueness lock.
  const claimed = await putJSON(
    emailKey(normalised),
    { userId: id },
    { createOnly: true }
  );
  if (!claimed) return 'taken';
  const user: UserRecord = {
    id,
    name: name.trim(),
    email: normalised,
    passwordHash: await hashPassword(password),
    createdAt: new Date().toISOString(),
  };
  await putJSON(userKey(id), user);
  return user;
}

export async function getUser(id: string): Promise<UserRecord | null> {
  if (!/^[A-Za-z0-9_-]{8,40}$/.test(id)) return null;
  return getJSON<UserRecord>(userKey(id));
}

/** Checks a password. With the right one, `renew` gets a stronger hash if the kept one is from before. */
async function checkPassword(password: string, stored: string | undefined, renew: (passwordHash: string) => Promise<unknown>): Promise<boolean> {
  const ok = await verifyPassword(password, stored ?? DUMMY_HASH);
  if (stored && isOldHash(stored)) {
    if (ok) await renew(await hashPassword(password));
    // An old hash is quicker to check, and that would tell that the account exists.
    else await verifyPassword(password, DUMMY_HASH);
  }
  return ok && !!stored;
}

export async function checkLogin(
  email: string,
  password: string
): Promise<UserRecord | null> {
  const ref = await getJSON<{ userId: string }>(emailKey(email));
  const user = ref ? await getUser(ref.userId) : null;
  const old = user?.passwordHash;
  const ok = await checkPassword(password, old, passwordHash => updateJSON<UserRecord>(userKey(user!.id), u => (u?.passwordHash === old ? { ...u!, passwordHash } : null)));
  return ok ? user : null;
}

const CODES = 6;
const codeHashes = (userId: string, code: string) => stamps(`codigo.${userId}.${code.toLowerCase().replace(/[^a-z0-9]/g, '')}`);

/** Gives new recovery codes, to be shown once, and drops the old ones. Each has about 59 bits, so a keyed hash is enough. */
export async function freshCodes(userId: string): Promise<string[]> {
  const codes = Array.from({ length: CODES }, () => newCode(12).match(/.{4}/g)!.join('-'));
  await updateJSON<UserRecord>(userKey(userId), u => u && { ...u, codes: codes.map(c => codeHashes(userId, c)[0]) });
  return codes;
}

/** Trades a recovery code for a new password. The code is spent and every open session ends. */
export async function resetPassword(email: string, code: string, password: string): Promise<UserRecord | null> {
  const ref = await getJSON<{ userId: string }>(emailKey(email));
  // Worked out either way, so the time does not tell which e-mails exist.
  const passwordHash = await hashPassword(password);
  if (!ref) return null;
  const hashes = codeHashes(ref.userId, code);
  return updateJSON<UserRecord>(userKey(ref.userId), u => (u?.codes?.some(c => hashes.includes(c)) ? { ...u, passwordHash, codes: u.codes.filter(c => !hashes.includes(c)), since: Math.floor(Date.now() / 1000) } : null));
}

export async function eraseUser(user: UserRecord): Promise<void> {
  await del(emailKey(user.email));
  await del(userKey(user.id));
}

export async function adminExists(): Promise<boolean> {
  return (await getJSON<AdminRecord>(ADMIN_KEY)) !== null;
}

/** Creates the single admin. Returns false if one already exists. */
export async function createAdmin(
  username: string,
  password: string
): Promise<boolean> {
  const record: AdminRecord = {
    username: username.trim().toLowerCase(),
    passwordHash: await hashPassword(password),
    createdAt: new Date().toISOString(),
  };
  return putJSON(ADMIN_KEY, record, { createOnly: true });
}

export async function checkAdminLogin(
  username: string,
  password: string
): Promise<boolean> {
  const admin = await getJSON<AdminRecord>(ADMIN_KEY);
  const old = admin?.passwordHash;
  const ok = await checkPassword(password, old, passwordHash => updateJSON<AdminRecord>(ADMIN_KEY, a => (a?.passwordHash === old ? { ...a!, passwordHash } : null)));
  return ok && !!admin && admin.username === username.trim().toLowerCase();
}

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: SESSION_TTL_S,
};

const sessionKey = (sid: string) => `sessions/${sid}.json`;

/** The admin session names the exact admin record, so it dies with that record. */
const adminSub = (a: AdminRecord) => `admin:${a.username}:${a.createdAt}`;

const cookieName = (role: SessionPayload['role']) => (role === 'admin' ? ADMIN_COOKIE : USER_COOKIE);

/**
 * Each login writes a session record and logout deletes it, so a copied token
 * stops working at logout instead of at its expiry date.
 */
// shortcut: a session that expires unused leaves its small record behind; add a
// cleanup cron if the store grows.
export async function startSession(
  userId: string,
  role: SessionPayload['role']
): Promise<void> {
  let sub = userId;
  if (role === 'admin') {
    const admin = await getJSON<AdminRecord>(ADMIN_KEY);
    if (!admin) throw new Error('no admin account');
    sub = adminSub(admin);
  }
  const sid = newId(24);
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_S;
  await putJSON(sessionKey(sid), { sub, role, exp });
  (await cookies()).set(
    cookieName(role),
    signSession({ sid, sub, role, exp }),
    cookieOptions
  );
}

async function liveSession(
  role: SessionPayload['role']
): Promise<SessionPayload | null> {
  const s = verifySession((await cookies()).get(cookieName(role))?.value);
  if (!s || s.role !== role) return null;
  const record = await getJSON<{ sub: string; role: string }>(sessionKey(s.sid));
  return record && record.sub === s.sub && record.role === role ? s : null;
}

export async function endSession(role: SessionPayload['role']): Promise<void> {
  const jar = await cookies();
  const s = verifySession(jar.get(cookieName(role))?.value);
  if (s) await del(sessionKey(s.sid));
  jar.delete(cookieName(role));
}

export async function currentUser(): Promise<UserRecord | null> {
  const s = await liveSession('user');
  const user = s && (await getUser(s.sub));
  return user && s.exp - SESSION_TTL_S >= (user.since ?? 0) ? user : null;
}

export async function isAdmin(): Promise<boolean> {
  const s = await liveSession('admin');
  if (!s) return false;
  const admin = await getJSON<AdminRecord>(ADMIN_KEY);
  return !!admin && adminSub(admin) === s.sub;
}
