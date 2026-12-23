import { deviceOf } from '@/lib/server/device';
import { fail, json, readBody } from '@/lib/server/http';
import { clientIp, overLimit } from '@/lib/server/limits';
import { checkAnswer, readRound } from '@/lib/server/rounds';
import { checkSchema } from '@/lib/validation';

/** Corrects one answer. Reads only the shared cache, so it is quick. */
export async function POST(req: Request) {
  // A whole school can share one address, so this only stops a flood.
  if (overLimit(`check:${clientIp(req)}`, 6000, 3600_000)) return fail('Muitas respostas seguidas. Espere um pouco.', 429);
  const body = await readBody(req, checkSchema);
  if (!body.ok) return body.res;
  const round = readRound(body.data.ticket);
  if (!round) return fail('Essa rodada venceu. Comece outra.', 410);
  const checked = await checkAnswer(round, body.data.index, body.data.choice, body.data.timeMs, await deviceOf());
  return checked ? json(checked) : fail('Essa resposta não existe nesta rodada.', 422);
}
