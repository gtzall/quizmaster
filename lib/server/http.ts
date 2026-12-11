import type { z } from 'zod';
import { firstIssue } from '../validation';

export const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export const fail = (message: string, status: number) =>
  json({ error: message }, status);

/**
 * Parses a JSON body against a schema. Requiring application/json also blocks
 * cross-site form posts (they cannot set it without a CORS preflight).
 */
export async function readBody<S extends z.ZodType>(
  req: Request,
  schema: S
): Promise<{ ok: true; data: z.infer<S> } | { ok: false; res: Response }> {
  if (!req.headers.get('content-type')?.includes('application/json')) {
    return { ok: false, res: fail('Envie JSON.', 415) };
  }
  const raw = await req.text();
  if (raw.length > 200_000)
    return { ok: false, res: fail('Conteúdo grande demais.', 413) };
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return { ok: false, res: fail('JSON inválido.', 400) };
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success)
    return { ok: false, res: fail(firstIssue(parsed.error), 422) };
  return { ok: true, data: parsed.data };
}
