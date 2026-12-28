import { mergeHistory } from '../game/stats';
import type { Attempt } from '../validation';
import { del, getJSON, updateJSON } from './store';

const key = (userId: string) => `progress/${userId}.json`;

export async function getHistory(userId: string): Promise<Attempt[]> {
  return (await getJSON<{ attempts: Attempt[] }>(key(userId)))?.attempts ?? [];
}

export const eraseHistory = (userId: string) => del(key(userId));

export async function addAttempts(userId: string, incoming: Attempt[]): Promise<Attempt[]> {
  return (await updateJSON<{ attempts: Attempt[] }>(key(userId), v => ({ attempts: mergeHistory(v?.attempts ?? [], incoming) })))!.attempts;
}
