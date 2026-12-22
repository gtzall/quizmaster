import { cookies } from 'next/headers';
import { newId } from './crypto';

const COOKIE = 'qm_aparelho';

/** A random number for this browser, so an answer key it already saw is not worth points. It says nothing about the person. */
export async function deviceOf(): Promise<string | null> {
  const id = (await cookies()).get(COOKIE)?.value;
  return id && /^[\w-]{16}$/.test(id) ? id : null;
}

/** Same number, made on the first round and renewed on each one. It has to outlive a week. */
export async function markDevice(): Promise<string> {
  const id = (await deviceOf()) ?? newId(12);
  (await cookies()).set(COOKIE, id, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 8 * 24 * 3600 });
  return id;
}
