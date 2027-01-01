import { z } from 'zod';
import { fail, json, readBody } from '@/lib/server/http';
import { clientIp, overLimit } from '@/lib/server/limits';
import { contar } from '@/lib/server/uso';
import { DO_NAVEGADOR } from '@/lib/uso';

const schema = z.strictObject({ o: z.enum(DO_NAVEGADOR) });

/**
 * "One more was opened": the only two things the server would not see by itself. There is no field for a number or for
 * who it was. Someone set on inflating it can, slowly; the address limit is in memory and is not kept.
 */
export async function POST(req: Request) {
  if (overLimit(`uso:${clientIp(req)}`, 120, 3600_000) || overLimit('uso:todos', 3000, 3600_000)) return fail('Muitos pedidos seguidos.', 429);
  const body = await readBody(req, schema);
  if (!body.ok) return body.res;
  contar([body.data.o]);
  return json({ ok: true });
}
