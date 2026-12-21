import { fail, json, readBody } from '@/lib/server/http';
import { checkAnswer, readRound } from '@/lib/server/rounds';
import { checkSchema } from '@/lib/validation';

/** Corrects one answer. Touches no storage, so it is quick. */
export async function POST(req: Request) {
  const body = await readBody(req, checkSchema);
  if (!body.ok) return body.res;
  const round = readRound(body.data.ticket);
  if (!round) return fail('Essa rodada venceu. Comece outra.', 410);
  const checked = await checkAnswer(round, body.data.index, body.data.choice, body.data.timeMs);
  return checked ? json(checked) : fail('Essa resposta não existe nesta rodada.', 422);
}
