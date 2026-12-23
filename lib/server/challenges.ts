import type { Question } from '../questions/types';
import { readCode } from './classes';
import { newCode, sameSecret, stamp } from './crypto';
import { teller } from './explanations';
import { getPlayer, giveBadge } from './players';
import { questionsById } from './questions';
import type { Round } from './rounds';
import { getJSON, list, putJSON, updateJSON } from './store';

/** What other people see of a player in a challenge. Never the account name. */
export interface Face {
  nick: string | null;
  look: string;
}

export interface Challenge {
  code: string;
  label: string;
  questions: Question[];
  by: Face & { userId: string | null };
  answers: (number | null)[];
  createdAt: string;
}

export interface Reply extends Face {
  /** One reply per account, or per round for a visitor. */
  id: string;
  userId: string | null;
  answers: (number | null)[];
  at: string;
  reaction?: number;
}

export const TTL_DAYS = 60;
export const MAX_REPLIES = 30;
const key = (code: string) => `desafios/${code}.json`;
const replyPrefix = (code: string) => `desafio-respostas/${code}/`;

/** The pass proves someone finished the challenge, so the answers are no spoiler to them. */
export const passFor = (code: string) => stamp(`desafio.${code}`);
export const passOk = (code: string, pass: string | null) => !!pass && sameSecret(pass, passFor(code));

export async function getChallenge(raw: string): Promise<Challenge | null> {
  const code = readCode(raw);
  const c = code ? await getJSON<Challenge>(key(code)) : null;
  return c && Date.now() - Date.parse(c.createdAt) < TTL_DAYS * 86_400_000 ? c : null;
}

/**
 * Finds the questions of a round again by id. The browser never sends the text,
 * otherwise a challenge would carry any message to another student.
 */
async function questionsOf(round: Round): Promise<Question[] | null> {
  const found = await questionsById(round.qs.map(q => q.id));
  return found.length === round.qs.length && found.every((q, i) => q.correct === round.qs[i].c) ? found : null;
}

async function faceOf(userId: string | null, look: string): Promise<Face> {
  const p = userId ? await getPlayer(userId) : null;
  return { nick: p?.nick ?? null, look: p?.nick ? p.look : look };
}

export async function createChallenge(round: Round, answers: (number | null)[], look: string): Promise<Challenge | string> {
  if (round.qs.some(q => q.id.startsWith('otdb-'))) return 'As questões do Open Trivia DB mudam toda hora e não dá para guardar. Desafie com uma rodada do ENEM.';
  const questions = await questionsOf(round);
  if (!questions) return 'O enem.dev não respondeu e não deu para montar o desafio. Tente de novo em um minuto.';
  const record: Challenge = {
    code: newCode(),
    label: round.label,
    questions,
    by: { ...(await faceOf(round.uid, look)), userId: round.uid },
    answers,
    createdAt: new Date().toISOString(),
  };
  if (!(await putJSON(key(record.code), record, { createOnly: true, ttlDays: TTL_DAYS }))) return 'Não deu para criar agora. Tente de novo.';
  return record;
}

export async function reply(c: Challenge, round: Round, answers: (number | null)[], look: string): Promise<'ok' | 'full'> {
  // The first round of the person who sent it is already in the challenge.
  if (round.uid && round.uid === c.by.userId) return 'ok';
  if ((await list(replyPrefix(c.code))).length >= MAX_REPLIES) return 'full';
  const id = round.uid ?? round.id;
  const r: Reply = { id, userId: round.uid, ...(await faceOf(round.uid, look)), answers, at: new Date().toISOString() };
  const first = await putJSON(`${replyPrefix(c.code)}${id}.json`, r, { createOnly: true, ttlDays: TTL_DAYS });
  if (first && c.by.userId) await giveBadge(c.by.userId, 'turma-junta');
  return 'ok';
}

/** A reply sent from an account only takes a reaction from that account. */
export async function react(code: string, replyId: string, reaction: number, me: string | null): Promise<boolean> {
  return (await updateJSON<Reply>(`${replyPrefix(code)}${replyId}.json`, r => (r && (!r.userId || r.userId === me) ? { ...r, reaction } : null), { ttlDays: TTL_DAYS })) !== null;
}

/** Everyone's answers side by side. Only for who finished it, or who sent it. */
export async function comparison(c: Challenge, me: string | null, myRound: string | null) {
  const replies = (await Promise.all((await list(replyPrefix(c.code))).map(k => getJSON<Reply>(k)))).filter((r): r is Reply => !!r);
  replies.sort((a, b) => a.at.localeCompare(b.at));
  // Each person reads about the option they marked.
  const mine = replies.find(r => r.id === myRound || (!!me && me === r.userId))?.answers ?? c.answers;
  const why = await teller();
  return {
    label: c.label,
    questions: c.questions.map((q, i) => ({ ...q, explanation: q.explanation ?? why(q.id, mine[i] ?? null) })),
    by: { nick: c.by.nick, look: c.by.look, answers: c.answers, you: !!me && me === c.by.userId },
    replies: replies.map(r => {
      const you = r.id === myRound || (!!me && me === r.userId);
      // The id lets its owner react, so only the owner gets it.
      return { id: you ? r.id : null, nick: r.nick, look: r.look, answers: r.answers, reaction: r.reaction ?? null, you };
    }),
  };
}
export type Comparison = Awaited<ReturnType<typeof comparison>>;
