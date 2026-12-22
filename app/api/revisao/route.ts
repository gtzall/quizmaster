import { currentUser } from '@/lib/server/auth';
import { fail, json, readBody } from '@/lib/server/http';
import { overLimit } from '@/lib/server/limits';
import { bringSlips, getPlayer, noteReason } from '@/lib/server/players';
import { notebookSchema } from '@/lib/validation';

/** The notebook of mistakes of whoever is signed in. Nobody else can read it. */
export async function GET() {
  const user = await currentUser();
  if (!user) return fail('Entre na sua conta.', 401);
  return json({ slips: (await getPlayer(user.id)).slips ?? {} });
}

/** Notes why a question went wrong, or brings the notebook kept in the browser. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return fail('Entre na sua conta.', 401);
  if (overLimit(`notebook:${user.id}`, 300, 3600_000)) return fail('Espere um pouco.', 429);
  const body = await readBody(req, notebookSchema);
  if (!body.ok) return body.res;
  if ('slips' in body.data) await bringSlips(user.id, body.data.slips);
  else await noteReason(user.id, body.data.id, body.data.why);
  return json({ ok: true });
}
