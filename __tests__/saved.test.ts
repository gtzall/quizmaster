import { dropRound, follow, readHere, readWaiting, saveRound, type SavedRound } from '@/lib/client/saved';
import { LOCAL_QUESTIONS } from '@/lib/questions/local';

const questions = LOCAL_QUESTIONS.slice(0, 3);
const base: SavedRound = { slot: 'prova', mode: 'prova', label: 'x', at: Date.now(), notice: null, ticket: 't', questions, answers: [null, null, null], revealed: [false, false, false], receipts: [], index: 1, done: false };
const said = (x: Partial<SavedRound>) => JSON.stringify({ ...base, index: 0, ...x });

it('follows the same round in another tab and keeps its own place', () => {
  expect(follow(base, said({ answers: [2, null, null] }))).toMatchObject({ answers: [2, null, null], index: 1 });
  expect(follow(base, said({ done: true, index: 2 }))).toMatchObject({ done: true, index: 2 });
});

it('ignores another round, an older state and a removed one', () => {
  expect(follow(base, said({ ticket: 'outro' }))).toBeNull();
  expect(follow({ ...base, done: true }, said({}))).toBeNull();
  expect(follow({ ...base, revealed: [true, false, false] }, said({}))).toBeNull();
  expect(follow(base, null)).toBeNull();
});

/** Enough of a browser store for Object.keys to list what was written. */
class Store {
  [k: string]: unknown;
  getItem(k: string) {
    return (this[k] as string | undefined) ?? null;
  }
  setItem(k: string, v: string) {
    this[k] = v;
  }
  removeItem(k: string) {
    delete this[k];
  }
}

it('keeps two rounds of the same mode apart and forgets only the one it is told to', () => {
  const g = globalThis as unknown as Record<string, unknown>;
  g.localStorage = new Store();
  g.window = g;
  const now = Date.now();
  // Each tab has its own session store.
  g.sessionStorage = new Store();
  saveRound({ ...base, at: now - 1000, answers: [1, null, null] });
  g.sessionStorage = new Store();
  saveRound({ ...base, at: now, answers: [2, 3, null] });
  expect(readWaiting().map(r => r.answers[0])).toEqual([2, 1]);
  dropRound('prova', now);
  expect(readHere('prova')).toBeNull();
  expect(readWaiting().map(r => r.answers[0])).toEqual([1]);
  // A round from before each one had its own place moves there, once.
  (g.localStorage as Store).setItem('qm.rodada.prova', JSON.stringify({ ...base, at: now - 5, answers: [0, null, null] }));
  saveRound({ ...base, at: now - 5, answers: [0, 1, null] });
  expect(readWaiting()).toHaveLength(2);
});
