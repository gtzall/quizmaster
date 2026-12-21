import { CAST_IDS } from '@/components/caststub/types';
import { currentUser } from '@/lib/server/auth';
import { createChallenge, passFor } from '@/lib/server/challenges';
import { fail, json, readBody } from '@/lib/server/http';
import { clientIp, overLimit } from '@/lib/server/limits';
import { readProof, readRound } from '@/lib/server/rounds';
import { challengeSchema } from '@/lib/validation';

/** Turns a finished round into a link. The questions come from the sealed ticket, never from the browser. */
export async function POST(req: Request) {
  if (overLimit(`challenge:${clientIp(req)}`, 40, 3600_000)) return fail('Muitos desafios seguidos. Espere um pouco.', 429);
  const body = await readBody(req, challengeSchema);
  if (!body.ok) return body.res;
  const round = readRound(body.data.ticket);
  const answers = round && readProof(round, body.data.proof);
  if (!round || !answers) return fail('Essa rodada venceu. Comece outra.', 410);
  if (round.mode === 'desafio') return fail('Esta rodada já é um desafio. Passe o mesmo link adiante.', 422);
  // A ticket opened with an account only makes challenges for that account.
  if (round.uid && round.uid !== (await currentUser())?.id) return fail('Entre na conta que fez a rodada.', 401);
  const look = (CAST_IDS as readonly string[]).includes(body.data.look) ? body.data.look : 'borracha';
  const made = await createChallenge(round, answers, look);
  return typeof made === 'string' ? fail(made, 422) : json({ code: made.code, pass: passFor(made.code) }, 201);
}
