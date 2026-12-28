import type { UserRecord } from './auth';
import { stamp, verifyPassword } from './crypto';
import { fail } from './http';
import { getJSON, updateJSON } from './store';

/**
 * Login throttle. It never locks an account: past the free tries, each new try
 * on the same key waits its turn, and the gap doubles every 4 failures. The
 * owner's right password always gets through; guessing slows to 2 a minute.
 */
// shortcut: these counters live in one serverless instance. Failures on one account are
// also counted in the store, below; one address trying many accounts is not.
const WINDOW_MS = 15 * 60_000;
const MAX_WAIT_MS = 8_000;
const MAX_GAP_MS = 30_000;

interface Entry {
  count: number;
  reset: number;
  nextAt: number;
}
const entries = new Map<string, Entry>();

function entry(key: string, windowMs: number): Entry {
  const now = Date.now();
  // Keeps the map from growing without end under a flood of made-up keys.
  if (entries.size > 5000)
    for (const [k, e] of entries) if (e.reset < now) entries.delete(k);
  let e = entries.get(key);
  if (!e || e.reset < now) {
    e = { count: 0, reset: now + windowMs, nextAt: 0 };
    entries.set(key, e);
  }
  return e;
}

/**
 * Call before checking a password. `waitMs` is how long to hold this try;
 * `ok: false` means the queue is too long and the request should get a 429.
 */
export function takeTurn(key: string, freeTries: number): { ok: boolean; waitMs: number } {
  const e = entry(key, WINDOW_MS);
  const now = Date.now();
  // Counted before the answer is known, so parallel guesses do not slip by.
  if (e.count < freeTries) {
    e.count++;
    return { ok: true, waitMs: 0 };
  }
  const at = Math.max(now, e.nextAt);
  const waitMs = at - now;
  if (waitMs > MAX_WAIT_MS) return { ok: false, waitMs };
  e.nextAt = at + Math.min(MAX_GAP_MS, 1000 * 2 ** Math.floor((e.count - freeTries) / 4));
  e.reset = Math.max(e.reset, e.nextAt);
  e.count++;
  return { ok: true, waitMs };
}

/** Holds the request for its turn. Returns the 429 response when it is too soon. */
export async function holdLogin(turns: { ok: boolean; waitMs: number }[]): Promise<Response | null> {
  const waitMs = Math.max(...turns.map(t => t.waitMs));
  if (turns.some(t => !t.ok)) {
    const seconds = Math.ceil(waitMs / 1000);
    return Response.json(
      { error: `Muitas tentativas seguidas. Espere ${seconds} segundos e tente de novo.` },
      { status: 429, headers: { 'Retry-After': String(seconds), 'Cache-Control': 'no-store' } }
    );
  }
  if (waitMs) await new Promise(r => setTimeout(r, waitMs));
  return null;
}

/** The right password clears the key; `one` only gives back this try. */
export function loginOk(key: string, one = false): void {
  const e = entries.get(key);
  if (!e) return;
  if (one) e.count = Math.max(0, e.count - 1);
  else entries.delete(key);
}

/**
 * Failures on one account, seen by every server. One address stops first, so by
 * itself it cannot shut the owner out; many addresses together can, for up to an
 * hour, and a recovery code still works, because it has its own count.
 */
const SHARED_MS = 3600_000;
const PER_ADDRESS = 20;
const PER_ACCOUNT = 100;
interface Failures {
  reset: number;
  total: number;
  by: Record<string, number>;
}
const failuresKey = (account: string) => `tentativas/${stamp(`tentativa.${account}`)}.json`;
const addressMark = (ip: string) => stamp(`endereco.${ip}`);
const live = (f: Failures | null) => (f && f.reset > Date.now() ? f : null);

/** The refusal when an account had too many wrong guesses, or null. Only reads. */
export async function tooManyFailures(account: string, ip: string): Promise<Response | null> {
  const f = live(await getJSON<Failures>(failuresKey(account)));
  if (!f || (f.total < PER_ACCOUNT && (f.by[addressMark(ip)] ?? 0) < PER_ADDRESS)) return null;
  const minutes = Math.ceil((f.reset - Date.now()) / 60_000);
  return Response.json(
    { error: `Muitas tentativas erradas. Espere ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'} e tente de novo.` },
    { status: 429, headers: { 'Retry-After': String(minutes * 60), 'Cache-Control': 'no-store' } }
  );
}

/** Written only when a guess is wrong, so a normal sign-in costs no write. */
export async function countFailure(account: string, ip: string): Promise<void> {
  const mark = addressMark(ip);
  await updateJSON<Failures>(
    failuresKey(account),
    old => {
      const f = live(old) ?? { reset: Date.now() + SHARED_MS, total: 0, by: {} };
      return { ...f, total: f.total + 1, by: { ...f.by, [mark]: (f.by[mark] ?? 0) + 1 } };
    },
    { ttlDays: 1 }
  );
}

/** Asks for the password again before something that cannot be undone. Returns the refusal, or null. */
export async function samePerson(req: Request, user: UserRecord, password: string): Promise<Response | null> {
  const key = `again:${clientIp(req)}:${user.id}`;
  const ip = clientIp(req);
  const tooSoon = (await holdLogin([takeTurn(key, 5)])) ?? (await tooManyFailures(`de-novo:${user.id}`, ip));
  if (tooSoon) return tooSoon;
  if (!(await verifyPassword(password, user.passwordHash))) {
    await countFailure(`de-novo:${user.id}`, ip);
    return fail('A senha não confere.', 403);
  }
  loginOk(key);
  return null;
}

/** Plain counter for signups and the like. */
export function overLimit(key: string, max: number, windowMs: number): boolean {
  const e = entry(`count:${key}`, windowMs);
  e.count++;
  return e.count > max;
}

/**
 * x-forwarded-for can be written by the client. Vercel overwrites these headers
 * at its edge, and Railway does it with x-real-ip, so they are only read there;
 * anywhere else every caller shares one key.
 */
export function clientIp(req: Request): string {
  if (process.env.RAILWAY_ENVIRONMENT_ID) return req.headers.get('x-real-ip')?.trim() || 'local';
  if (!process.env.VERCEL) return 'local';
  return req.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip')?.trim() || 'local';
}
