import { createHash } from 'node:crypto';
import { cookies } from 'next/headers';
import {
  hashPassword,
  newId,
  SESSION_TTL_S,
  signSession,
  verifyPassword,
  verifySession,
  type SessionPayload,
} from './crypto';
import { del, getJSON, putJSON } from './store';

export const USER_COOKIE = 'qm_session';
export const ADMIN_COOKIE = 'qm_admin';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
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

// Equalises timing between "no such email" and "wrong password".
const DUMMY_HASH = 'scrypt$AAAAAAAAAAAAAAAAAAAAAA$' + 'A'.repeat(86);

export async function checkLogin(
  email: string,
  password: string
): Promise<UserRecord | null> {
  const ref = await getJSON<{ userId: string }>(emailKey(email));
  const user = ref ? await getUser(ref.userId) : null;
  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  return ok && user ? user : null;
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
  const ok = await verifyPassword(password, admin?.passwordHash ?? DUMMY_HASH);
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
  return s ? getUser(s.sub) : null;
}

export async function isAdmin(): Promise<boolean> {
  const s = await liveSession('admin');
  if (!s) return false;
  const admin = await getJSON<AdminRecord>(ADMIN_KEY);
  return !!admin && adminSub(admin) === s.sub;
}
