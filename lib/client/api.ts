import { working } from './going';

/** JSON call to our own API. Throws with a message that can be shown as it is. */
export async function api<T>(url: string, init: { method?: string; body?: unknown; headers?: Record<string, string> } = {}): Promise<T> {
  const done = working();
  const res = await fetch(url, {
    method: init.method ?? (init.body === undefined ? 'GET' : 'POST'),
    headers: { ...(init.body === undefined ? {} : { 'Content-Type': 'application/json' }), ...init.headers },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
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
