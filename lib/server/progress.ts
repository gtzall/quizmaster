import { mergeHistory } from '../game/stats';
import type { Attempt } from '../validation';
import { del, getJSON, putJSON } from './store';

const key = (userId: string) => `progress/${userId}.json`;

export async function getHistory(userId: string): Promise<Attempt[]> {
  return (await getJSON<{ attempts: Attempt[] }>(key(userId)))?.attempts ?? [];
}

export const eraseHistory = (userId: string) => del(key(userId));

// shortcut: read-modify-write without a lock; two tabs saving in the same
// second can drop one attempt. Use ifMatch etags if that ever matters.
export async function addAttempts(
  userId: string,
  incoming: Attempt[]
): Promise<Attempt[]> {
  const attempts = mergeHistory(await getHistory(userId), incoming);
  await putJSON(key(userId), { attempts });
  return attempts;
}
