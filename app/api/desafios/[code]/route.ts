import { currentUser } from '@/lib/server/auth';
import { comparison, getChallenge, passOk, react } from '@/lib/server/challenges';
import { deviceOf } from '@/lib/server/device';
import { fail, json, readBody } from '@/lib/server/http';
import { clientIp, overLimit } from '@/lib/server/limits';
import { reveal } from '@/lib/server/rounds';
import { reactionSchema } from '@/lib/validation';

type Ctx = { params: Promise<{ code: string }> };

/** The answers side by side, for the sender or for someone holding the pass of a finished round. */
export async function GET(req: Request, { params }: Ctx) {
  const c = await getChallenge((await params).code);
  if (!c) return fail('Esse desafio não existe mais.', 404);
  const me = (await currentUser())?.id ?? null;
  const sender = !!me && me === c.by.userId;
  if (!sender && !passOk(c.code, req.headers.get('x-passe'))) return fail('Termine o desafio para ver as respostas.', 403);
  await reveal(`desafio.${c.code}`, c.questions.map(q => q.id), [me, await deviceOf()]);
  return json({ comparison: await comparison(c, me, req.headers.get('x-rodada')) });
}

/** A ready-made reaction, on your own reply only: the round id is known to whoever played it. */
export async function POST(req: Request, { params }: Ctx) {
  if (overLimit(`react:${clientIp(req)}`, 60, 3600_000)) return fail('Espere um pouco.', 429);
  const body = await readBody(req, reactionSchema);
  if (!body.ok) return body.res;
  const c = await getChallenge((await params).code);
  if (!c || !passOk(c.code, req.headers.get('x-passe'))) return fail('Termine o desafio primeiro.', 403);
  return (await react(c.code, body.data.reply, body.data.reaction, (await currentUser())?.id ?? null)) ? json({ ok: true }) : fail('Não achamos a sua resposta.', 404);
}
