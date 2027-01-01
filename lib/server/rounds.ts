import { unstable_cache } from 'next/cache';
import { botMove, DIFFICULTIES, roundLimit, type BotMove, type Difficulty } from '../game/bot';
import { dayOf, hourOf, MIN_MS_PER_HIT, periodStart, type RoundFacts } from '../game/ranking';
import type { Marked } from '../game/review';
import { SECONDS_PER_QUESTION } from '../game/scoring';
import { topicOf } from '../questions/topicOf';
import type { Question } from '../questions/types';
import { decrypt, encrypt, newId, stamp, stampOk } from './crypto';
import { teller } from './explanations';

/**
 * A round is a sealed ticket the browser carries but cannot read or change: which
 * questions went out, their answer keys and when. Answers are checked against it
 * here, so a result is always something the server worked out.
 */

export const ROUND_MODES = ['prova', 'treino', 'estudo', 'duelo', 'desafio'] as const;
export type RoundMode = (typeof ROUND_MODES)[number];

export interface Round {
  k: 'rodada';
  id: string;
  /** Who the points go to. Null for a visitor. */
  uid: string | null;
  mode: RoundMode;
  label: string;
  at: number;
  qs: { id: string; c: number; n: number; a: Question['area']; t?: string; x?: string }[];
  robot?: { who: Difficulty; moves: [choice: number, timeMs: number][] };
  desafio?: string;
  /** The browser it was opened in. */
  dev?: string;
  /** The person chose the questions, so it is worth no points. */
  free?: true;
}

const TTL_MS = 24 * 3600_000;

export function openRound(input: { uid: string | null; mode: RoundMode; label: string; questions: Question[]; robot?: Difficulty; desafio?: string; dev?: string; free?: boolean }, now = Date.now()) {
  const served = input.questions.map(q => ({ ...q, topic: topicOf(q)?.id }));
  const round: Round = {
    k: 'rodada',
    id: newId(12),
    uid: input.uid,
    mode: input.mode,
    label: input.label,
    at: now,
    qs: served.map(q => ({ id: q.id, c: q.correct, n: q.alternatives.length, a: q.area, ...(q.topic ? { t: q.topic } : {}), ...(q.explanation ? { x: q.explanation } : {}) })),
    desafio: input.desafio,
    dev: input.dev,
    ...(input.free ? { free: true } : {}),
  };
  if (input.robot) {
    const who = input.robot;
    // Decided before the first answer, so the robot never reacts to the player.
    round.robot = { who, moves: input.questions.map(q => botMove(q, who, Math.random, roundLimit(q))).map(m => [m.choice, m.timeMs]) };
  }
  return {
    ticket: encrypt(JSON.stringify(round)),
    /** The answer key and the explanations stay here until each question is answered. */
    questions: served.map(q => ({ ...q, correct: -1, explanation: null })),
    /** When the robot answers, not what. */
    robotMs: round.robot?.moves.map(m => m[1]),
  };
}

export function readRound(ticket: string, now = Date.now()): Round | null {
  try {
    const r = JSON.parse(decrypt(ticket)) as Round;
    return r.k === 'rodada' && now - r.at < TTL_MS ? r : null;
  } catch {
    return null;
  }
}

const firstSeen = new Map<string, string>();

/**
 * The first answer to a question is the one that counts, so nobody can look at
 * the correction and answer again. Memory settles requests in this instance and
 * the shared Next data cache settles the others.
 */
// shortcut: two instances asked in the same instant can both say "first"; write
// one createOnly record per answer if the store plan allows that many writes.
async function first(key: string, value: string, days = 1): Promise<string> {
  const held = firstSeen.get(key);
  if (held !== undefined) return held;
  firstSeen.set(key, value);
  if (firstSeen.size > 20_000) for (const k of [...firstSeen.keys()].slice(0, 5000)) firstSeen.delete(k);
  const shared = await unstable_cache(async () => value, ['resposta', key], { revalidate: days * 24 * 3600 })();
  firstSeen.set(key, shared);
  return shared;
}

/** Whether this round or sheet is being handed in for the first time, so one sent twice is counted once. */
export async function primeiraEntrega(id: string): Promise<boolean> {
  const eu = newId(6);
  return (await first(`contada.${id}`, eu)) === eu;
}

const mark = (choice: number | null) => (choice === null ? 'x' : String(choice));
const fromMark = (c: string) => (c === 'x' ? null : Number(c));

/** The first answer card handed in for an exam is the only one. */
export const handIn = async (round: Round, answers: readonly (number | null)[]) => [...(await first(`${round.id}.prova`, answers.map(mark).join('')))].map(fromMark);

/** A visitor's round goes to the first account that hands it in, so signing up at the end loses nothing. */
export const ownerOf = async (round: Round, userId: string) => round.uid ?? first(`${round.id}.dono`, userId);

/**
 * Notes that these people and browsers saw the keys of these questions, and says
 * which ones they had already seen this week in another round. Those give no
 * points: otherwise a round without an account would be an answer sheet for the next.
 */
export async function reveal(roundId: string, ids: readonly string[], who: readonly (string | null | undefined)[], now = Date.now()): Promise<Set<string>> {
  const week = periodStart('semana', dayOf(now));
  const eyes = [...new Set(who.filter(w => !!w))];
  const known = new Set<string>();
  await Promise.all(ids.flatMap(id => eyes.map(async w => (await first(`visto.${w}.${week}.${id}`, roundId, 8)) !== roundId && known.add(id))));
  return known;
}

const proofText = (round: Round, card: string) => `entrega.${round.id}.${card}`;
/** Says "these were the final answers of this round", so a challenge cannot carry better ones. */
export const proofOf = (round: Round, answers: readonly (number | null)[]) => {
  const card = answers.map(mark).join('');
  return `${card}.${stamp(proofText(round, card))}`;
};
export function readProof(round: Round, proof: string): (number | null)[] | null {
  const [card, mac = ''] = proof.split('.');
  return card.length === round.qs.length && stampOk(proofText(round, card), mac) ? [...card].map(fromMark) : null;
}

const receiptText = (round: string, i: number, choice: number | null, ms: number) => `recibo.${round}.${i}.${mark(choice)}.${ms}`;

export interface Checked {
  /** The answer that counts: the first one given. */
  choice: number | null;
  correct: number;
  explanation: string | null;
  review?: boolean;
  receipt: string;
  robot?: BotMove;
}

export async function checkAnswer(round: Round, index: number, choice: number | null, timeMs: number, dev: string | null = null): Promise<Checked | null> {
  const q = round.qs[index];
  // An exam is only corrected when it is handed in.
  if (!q || round.mode === 'prova' || (choice !== null && choice >= q.n)) return null;
  const [held, why] = await Promise.all([first(`${round.id}.${index}`, mark(choice)), teller(), reveal(round.id, [q.id], [round.uid, round.dev, dev])]);
  const counted = fromMark(held);
  const ms = Math.max(0, Math.round(timeMs));
  const move = round.robot?.moves[index];
  return {
    choice: counted,
    correct: q.c,
    ...(q.x ? { explanation: q.x } : why(q.id, counted)),
    receipt: `${index}.${mark(counted)}.${ms}.${stamp(receiptText(round.id, index, counted, ms))}`,
    ...(move ? { robot: { choice: move[0], timeMs: move[1], correct: move[0] === q.c } } : {}),
  };
}

/** Answers backed by a receipt. Anything made up or repeated is dropped. */
export function readReceipts(round: Round, receipts: readonly string[]): (number | null)[] {
  const answers: (number | null)[] = round.qs.map(() => null);
  const used = new Set<number>();
  for (const r of receipts) {
    const [i, c, ms, mac] = r.split('.');
    const index = Number(i);
    if (!mac || !(index in answers) || used.has(index)) continue;
    const choice = fromMark(c);
    if (!stampOk(receiptText(round.id, index, choice, Number(ms)), mac)) continue;
    used.add(index);
    answers[index] = choice;
  }
  return answers;
}

export interface Scored {
  facts: RoundFacts;
  hits: Marked[];
  /** Most right answers a person could give in the time since the round opened. */
  maxHits: number;
}

export function scoreRound(round: Round, answers: readonly (number | null)[], now = Date.now()): Scored {
  const facts: RoundFacts = { mode: round.mode, total: round.qs.length, answered: 0, correct: 0, run: 0, inTime: false, hour: hourOf(now), byArea: {} };
  const hits: Marked[] = [];
  let run = 0;
  round.qs.forEach((q, i) => {
    const a = answers[i] ?? null;
    const slot = (facts.byArea[q.a] ??= { correct: 0, total: 0 });
    slot.total++;
    if (a !== null) facts.answered++;
    run = a === q.c ? run + 1 : 0;
    facts.run = Math.max(facts.run, run);
    if (a === q.c) {
      facts.correct++;
      slot.correct++;
    }
    // In an exam every key is shown at the end, so every question was seen.
    if (a !== null || round.mode === 'prova') hits.push({ id: q.id, area: q.a, topic: q.t, right: a === q.c, blank: a === null });
  });
  // A minute of slack: the clock on the page starts after the cover opens.
  facts.inTime = now - round.at <= (round.qs.reduce((s, q) => s + SECONDS_PER_QUESTION[q.a], 0) + 60) * 1000;
  if (round.robot) facts.robot = { who: round.robot.who, correct: round.robot.moves.filter((m, i) => m[0] === round.qs[i].c).length };
  // Whoever picks the questions could pick ten easy ones for a badge as well.
  if (round.free) Object.assign(facts, { run: 0, byArea: {} });
  return { facts, hits, maxHits: round.free ? 0 : Math.floor((now - round.at) / MIN_MS_PER_HIT) };
}

export const isDifficulty = (v: string | null): v is Difficulty => !!v && (DIFFICULTIES as readonly string[]).includes(v);
export const isRoundMode = (v: string | null): v is RoundMode => !!v && (ROUND_MODES as readonly string[]).includes(v);
