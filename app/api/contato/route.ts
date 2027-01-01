import { fail, json, readBody } from '@/lib/server/http';
import { clientIp, overLimit } from '@/lib/server/limits';
import { guardarRecado, recadoSchema } from '@/lib/server/recados';

/** A message to whoever takes care of the site. Works without an account, and does not look at who has one. */
export async function POST(req: Request) {
  if (overLimit(`contato:${clientIp(req)}`, 15, 3600_000)) return fail('Muitos recados seguidos daqui. Espere um pouco e mande de novo.', 429);
  const body = await readBody(req, recadoSchema);
  if (!body.ok) return body.res;
  return (await guardarRecado(body.data)) ? json({ ok: true }, 201) : fail('A caixa de recados encheu hoje. Mande de novo amanhã.', 503);
}
