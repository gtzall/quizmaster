import { currentUser } from '@/lib/server/auth';
import { comparison, getChallenge, passFor, reply } from '@/lib/server/challenges';
import { deviceOf } from '@/lib/server/device';
import { teller } from '@/lib/server/explanations';
import { provenAnswers } from '@/lib/server/finish';
import { fail, json, readBody } from '@/lib/server/http';
import { clientIp, overLimit } from '@/lib/server/limits';
import { countRound, ownView } from '@/lib/server/players';
import { ownerOf, primeiraEntrega, proofOf, reveal, scoreRound } from '@/lib/server/rounds';
import { contar } from '@/lib/server/uso';
import { varrerHoje } from '@/lib/server/varrer';
import { toCast } from '@/components/cast/types';
import { finishSchema } from '@/lib/validation';

/** Ends a round: the server scores it, counts the points and gives the badges. */
export async function POST(req: Request) {
  if (overLimit(`finish:${clientIp(req)}`, 600, 3600_000)) return fail('Muitas rodadas seguidas. Espere um pouco.', 429);
  const body = await readBody(req, finishSchema);
  if (!body.ok) return body.res;
  const proven = await provenAnswers(body.data);
  if (!proven) return fail('Essa rodada venceu. Comece outra.', 410);
  varrerHoje();
  const { round, answers } = proven;
  const { facts, hits, maxHits } = scoreRound(round, answers);
  if (facts.answered && (await primeiraEntrega(round.id))) contar(['terminadas']);
  const user = await currentUser();
  const mine = !!user && user.id === (await ownerOf(round, user.id));
  const known = await reveal(round.id, hits.map(h => h.id), [mine ? user.id : null, round.uid, round.dev, await deviceOf()]);
  const why = await teller();
  const result = {
    correct: facts.correct,
    total: facts.total,
    // Not for a round of an account that is signed out: its points are still open.
    proof: mine || !round.uid ? proofOf(round, answers) : null,
    // The exam gets its key now; the other modes already have it.
    keys: round.mode === 'prova' ? round.qs.map((q, i) => ({ correct: q.c, ...(q.x ? { explanation: q.x } : why(q.id, answers[i] ?? null)) })) : undefined,
    // The first card handed in is the one that counts, and another tab may have sent it.
    answers: round.mode === 'prova' ? answers : undefined,
  };

  if (round.mode === 'desafio') {
    const c = await getChallenge(round.desafio!);
    if (!c) return json({ ...result, challenge: null });
    const look = toCast(body.data.look);
    // A challenge gives no points: someone already saw these answers.
    const state = await reply(c, round, answers, look);
    return json({ ...result, challenge: { code: c.code, pass: passFor(c.code), full: state === 'full', me: round.uid ?? round.id, comparison: await comparison(c, mine ? user.id : null, round.uid ?? round.id) } });
  }

  if (!mine) return json({ ...result, score: null });
  const counted = await countRound(user.id, round.id, facts, hits.map(h => ({ ...h, known: known.has(h.id) })), maxHits);
  if (counted.day) contar(counted.day === 'back' ? ['ativas', 'voltaram'] : ['ativas']);
  return json({ ...result, score: { gained: counted.gained, before: counted.before, badges: counted.badges, counted: counted.counted, repeated: counted.repeated, free: !!round.free, me: ownView(counted.player) } });
}
