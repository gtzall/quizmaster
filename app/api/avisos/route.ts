import { avisar, avisoSchema, existe } from '@/lib/server/avisos';
import { fail, json, readBody } from '@/lib/server/http';
import { clientIp, overLimit } from '@/lib/server/limits';

/** A mistake someone found. Works without an account, and the account of who has one is not even looked at. */
export async function POST(req: Request) {
  // A whole class can share one address. The address only counts here, in memory, and is not kept.
  if (overLimit(`avisos:${clientIp(req)}`, 40, 3600_000)) return fail('Muitos avisos seguidos daqui. Espere um pouco e mande de novo.', 429);
  const body = await readBody(req, avisoSchema);
  if (!body.ok) return body.res;
  if (!(await existe(body.data))) return fail('Não achamos essa questão ou prova.', 404);
  return (await avisar(body.data)) ? json({ ok: true }, 201) : fail('Chegaram avisos demais hoje. Mande de novo amanhã.', 503);
}
