import { working } from './going';

type Cedo = Window & { __qmCedo?: Record<string, Promise<unknown> | undefined> };
/** An answer the page asked for before the scripts arrived. Each serves once, and only while the page opens. */
export async function adiantada<T>(url: string): Promise<T | null> {
  const cedo = (window as Cedo).__qmCedo;
  const pedido = cedo?.[url];
  if (!cedo || !pedido) return null;
  delete cedo[url];
  return performance.now() < 15_000 ? ((await pedido) as T | null) : null;
}

/** Browsers refuse a larger body in a request that outlives its page. */
const KEEPALIVE_MAX = 60_000;

/** JSON call to our own API. Throws with a message that can be shown as it is. `keepalive`: it arrives even if the page closes now. */
export async function api<T>(url: string, init: { method?: string; body?: unknown; headers?: Record<string, string>; keepalive?: boolean } = {}): Promise<T> {
  const pronta = init.method || init.body !== undefined ? null : await adiantada<T>(url);
  if (pronta) return pronta;
  const done = working();
  const body = init.body === undefined ? undefined : JSON.stringify(init.body);
  const res = await fetch(url, {
    method: init.method ?? (init.body === undefined ? 'GET' : 'POST'),
    headers: { ...(init.body === undefined ? {} : { 'Content-Type': 'application/json' }), ...init.headers },
    body,
    keepalive: !!init.keepalive && new Blob([body ?? '']).size < KEEPALIVE_MAX,
    // A connection that hangs must end in a message, not in a page that waits forever.
    signal: AbortSignal.timeout(30_000),
  })
    .catch(() => null)
    .finally(done);
  if (!res) throw new Error('Sem conexão. Confira a internet e tente de novo.');
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok || !data) throw new Error(data?.error ?? 'O servidor não respondeu direito. Tente de novo.');
  return data;
}

export const messageOf = (e: unknown) => (e instanceof Error ? e.message : 'Algo deu errado.');
