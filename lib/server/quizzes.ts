import { LETTERS, type Question } from '../questions/types';
import type { QuizInput, Visibility } from '../validation';
import { newId } from './crypto';
import { getPlayer } from './players';
import { del, getJSON, list, putJSON, updateJSON } from './store';

export type ModerationStatus = 'none' | 'pending' | 'approved' | 'rejected';

export interface QuizRecord extends QuizInput {
  id: string;
  ownerId: string;
  /** Nickname of whoever made it, or null. Never the account name. */
  by: string | null;
  status: ModerationStatus;
  /** Set by a rejection and cleared only by an approval, so editing cannot bring it back. */
  blocked?: boolean;
  /** Saved after the editor learned to move the marked answer past blank boxes. */
  keyed?: true;
  createdAt: string;
  updatedAt: string;
}

export interface QuizSummary {
  id: string;
  title: string;
  subject: string;
  description: string;
  visibility: Visibility;
  status: ModerationStatus;
  by: string | null;
  count: number;
  /** Numbers of the questions whose key the author should check. */
  doubtful: number[];
  updatedAt: string;
}

const ID_RE = /^[A-Za-z0-9_-]{16}$/;
export const isQuizId = (id: string) => ID_RE.test(id);

const quizKey = (id: string) => `quizzes/${id}.json`;
const ownerKey = (owner: string, id: string) => `owners/${owner}/${id}.json`;
const modKey = (status: 'pending' | 'approved', id: string) =>
  `moderation/${status}/${id}.json`;
const idFromKey = (key: string) =>
  key
    .split('/')
    .pop()!
    .replace(/\.json$/, '');

/**
 * Questions whose stored key may be one the author did not mark: the old editor
 * dropped blank boxes and kept the old position. The record does not say how many
 * boxes there were, so these can only be pointed out. The first position and a
 * full set of five are always safe.
 */
export const doubtfulKeys = (q: QuizRecord): number[] =>
  q.keyed ? [] : q.questions.flatMap((x, i) => (x.correct > 0 && x.alternatives.length < 5 ? [i + 1] : []));

export const summarise = (q: QuizRecord): QuizSummary => ({
  id: q.id,
  title: q.title,
  subject: q.subject,
  description: q.description,
  visibility: q.visibility,
  status: q.status,
  by: q.by,
  count: q.questions.length,
  doubtful: doubtfulKeys(q),
  updatedAt: q.updatedAt,
});

/** Records made before kept the account name. It is replaced by the nickname, in the store too. */
async function withoutName(old: QuizRecord & { ownerName?: string }): Promise<QuizRecord | null> {
  const { nick } = await getPlayer(old.ownerId);
  const clean = (q: QuizRecord & { ownerName?: string }): QuizRecord => {
    const next = { ...q, by: nick };
    delete next.ownerName;
    return next;
  };
  return updateJSON<QuizRecord>(quizKey(old.id), q => q && clean(q)).catch(() => clean(old));
}

export async function getQuiz(id: string): Promise<QuizRecord | null> {
  const q = isQuizId(id) ? await getJSON<QuizRecord & { ownerName?: string }>(quizKey(id)) : null;
  return q && 'ownerName' in q ? withoutName(q) : q;
}

/** Owner and admin always; others when it is shared and moderation has not turned it down. */
export function canView(
  q: QuizRecord,
  viewer: { userId: string | null; admin: boolean }
): boolean {
  if (viewer.admin || q.ownerId === viewer.userId) return true;
  return q.visibility !== 'private' && !q.blocked && q.status !== 'rejected';
}

async function syncModeration(q: QuizRecord): Promise<void> {
  await del(modKey('pending', q.id));
  await del(modKey('approved', q.id));
  if (q.status === 'pending' || q.status === 'approved')
    await putJSON(modKey(q.status, q.id), {});
}

export async function saveQuiz(
  input: QuizInput,
  owner: { id: string; nick: string | null },
  existing?: QuizRecord
): Promise<QuizRecord> {
  const now = new Date().toISOString();
  // Any edit to a public quiz sends it back to moderation.
  const status: ModerationStatus =
    input.visibility === 'public' ? 'pending' : 'none';
  const record: QuizRecord = {
    ...input,
    id: existing?.id ?? newId(12),
    ownerId: owner.id,
    by: owner.nick,
    status,
    keyed: true,
    blocked: existing?.blocked || existing?.status === 'rejected',
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await putJSON(quizKey(record.id), record);
  await putJSON(ownerKey(owner.id, record.id), {});
  await syncModeration(record);
  return record;
}

/** A new nickname reaches the quizzes already made, so an old one does not stay around. */
export async function signQuizzes(ownerId: string, nick: string | null): Promise<void> {
  for (const q of await listByOwner(ownerId)) if (q.by !== nick) await updateJSON<QuizRecord>(quizKey(q.id), old => old && { ...old, by: nick });
}

/** The owner's entry goes last: it is how a deletion that stopped half way finds the rest. */
export async function deleteQuiz(q: Pick<QuizRecord, 'id' | 'ownerId'>): Promise<void> {
  await del(quizKey(q.id));
  await del(modKey('pending', q.id));
  await del(modKey('approved', q.id));
  await del(ownerKey(q.ownerId, q.id));
}

export async function setStatus(
  q: QuizRecord,
  status: 'approved' | 'rejected'
): Promise<QuizRecord> {
  const next = { ...q, status, blocked: status === 'rejected' };
  await putJSON(quizKey(q.id), next);
  await syncModeration(next);
  return next;
}

async function load(keys: string[]): Promise<QuizRecord[]> {
  const records = await Promise.all(keys.map(k => getQuiz(idFromKey(k))));
  return records
    .filter((r): r is QuizRecord => !!r)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

const keysOf = (ownerId: string) => list(`owners/${ownerId}/`);
export const listByOwner = async (ownerId: string) =>
  load(await keysOf(ownerId));
/** Without reading them, so a quiz whose record is already gone still counts. */
export const idsByOwner = async (ownerId: string) =>
  (await keysOf(ownerId)).map(idFromKey);
// shortcut: reads each record; fine for a few hundred quizzes, add an index file beyond that.
export const listApproved = async () =>
  (await load(await list('moderation/approved/'))).filter(
    q => q.status === 'approved' && q.visibility === 'public'
  );
export const listPending = async () =>
  (await load(await list('moderation/pending/'))).filter(
    q => q.status === 'pending'
  );

/** A user quiz as playable questions. */
export function quizToQuestions(q: QuizRecord): Question[] {
  return q.questions.map((item, i) => ({
    id: `user-${q.id}-${i}`,
    source: 'user',
    sourceLabel: q.by ? `Quiz de ${q.by}, ${q.subject}` : `Quiz de ${q.subject}`,
    year: null,
    area: 'geral',
    lang: 'pt',
    context: '',
    prompt: item.prompt,
    alternatives: item.alternatives.map((text, j) => ({
      letter: LETTERS[j],
      text,
      image: null,
    })),
    correct: item.correct,
    explanation: item.explanation || null,
  }));
}
