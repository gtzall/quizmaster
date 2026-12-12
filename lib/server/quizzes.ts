import { LETTERS, type Question } from '../questions/types';
import type { QuizInput, Visibility } from '../validation';
import { newId } from './crypto';
import { del, getJSON, list, putJSON } from './store';

export type ModerationStatus = 'none' | 'pending' | 'approved' | 'rejected';

export interface QuizRecord extends QuizInput {
  id: string;
  ownerId: string;
  ownerName: string;
  status: ModerationStatus;
  /** Set by a rejection and cleared only by an approval, so editing cannot bring it back. */
  blocked?: boolean;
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
  ownerName: string;
  count: number;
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

export const summarise = (q: QuizRecord): QuizSummary => ({
  id: q.id,
  title: q.title,
  subject: q.subject,
  description: q.description,
  visibility: q.visibility,
  status: q.status,
  ownerName: q.ownerName,
  count: q.questions.length,
  updatedAt: q.updatedAt,
});

export async function getQuiz(id: string): Promise<QuizRecord | null> {
  return isQuizId(id) ? getJSON<QuizRecord>(quizKey(id)) : null;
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
  owner: { id: string; name: string },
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
    ownerName: owner.name,
    status,
    blocked: existing?.blocked || existing?.status === 'rejected',
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await putJSON(quizKey(record.id), record);
  await putJSON(ownerKey(owner.id, record.id), {});
  await syncModeration(record);
  return record;
}

export async function deleteQuiz(q: QuizRecord): Promise<void> {
  await del(quizKey(q.id));
  await del(ownerKey(q.ownerId, q.id));
  await del(modKey('pending', q.id));
  await del(modKey('approved', q.id));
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

export const listByOwner = async (ownerId: string) =>
  load(await list(`owners/${ownerId}/`));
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
    sourceLabel: `Quiz de ${q.ownerName}, ${q.subject}`,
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
