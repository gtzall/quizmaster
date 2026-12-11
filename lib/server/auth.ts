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
import { getJSON, putJSON } from './store';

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

export async function startSession(
  sub: string,
  role: SessionPayload['role']
): Promise<void> {
  const token = signSession({
    sub,
    role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_S,
  });
  (await cookies()).set(
    role === 'admin' ? ADMIN_COOKIE : USER_COOKIE,
    token,
    cookieOptions
  );
}

export async function endSession(role: SessionPayload['role']): Promise<void> {
  (await cookies()).delete(role === 'admin' ? ADMIN_COOKIE : USER_COOKIE);
}

export async function currentUser(): Promise<UserRecord | null> {
  const s = verifySession((await cookies()).get(USER_COOKIE)?.value);
  if (!s || s.role !== 'user') return null;
  return getUser(s.sub);
}

export async function isAdmin(): Promise<boolean> {
  const s = verifySession((await cookies()).get(ADMIN_COOKIE)?.value);
  return !!s && s.role === 'admin';
}

// shortcut: in-memory limiter per serverless instance; move to a shared store if abused.
const attempts = new Map<string, { count: number; reset: number }>();
export function rateLimited(
  key: string,
  max = 8,
  windowMs = 15 * 60_000
): boolean {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.reset < now) {
    attempts.set(key, { count: 1, reset: now + windowMs });
    return false;
  }
  entry.count++;
  return entry.count > max;
}

/** Forget failures for a key after a successful login. */
export function resetLimit(key: string): void {
  attempts.delete(key);
}

export function clientIp(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
}
