import { follow, type SavedRound } from '@/lib/client/saved';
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
