import type { FinishInput } from '../validation';
import { handIn, readReceipts, readRound, type Round } from './rounds';

/** The answers a round is allowed to claim: receipts, or the answer card of an exam. */
export async function provenAnswers(body: FinishInput): Promise<{ round: Round; answers: (number | null)[] } | null> {
  const round = readRound(body.ticket);
  if (!round) return null;
  if (round.mode !== 'prova') return { round, answers: readReceipts(round, body.receipts) };
  const card = round.qs.map((q, i) => {
    const a = body.answers[i] ?? null;
    return a !== null && a < q.n ? a : null;
  });
  return { round, answers: await handIn(round, card) };
}
