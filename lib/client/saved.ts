'use client';

import type { BotMove } from '../game/bot';
import type { Question } from '../questions/types';

/**
 * A round in progress, kept in this browser after every answer. A refresh, the
 * back button, a dropped connection or signing in halfway never lose it. The
 * tab's own copy wins over the shared one, so two tabs do not mix their rounds.
 */
export interface SavedRound {
  slot: string;
  mode: 'treino' | 'estudo' | 'prova' | 'duelo' | 'quiz' | 'desafio';
  label: string;
  at: number;
  notice: string | null;
  ticket: string | null;
  /** As served, plus the answer key of each question already corrected. */
  questions: Question[];
  answers: (number | null)[];
  revealed: boolean[];
  receipts: string[];
  index: number;
  /** All answered; only handing in is left. */
  done: boolean;
  /** Time spent, set when the round ends. */
  ms?: number;
  robotMs?: number[];
  /** Duel: what each side did in the rounds already played. */
  duel?: { timeMs: number; bot: BotMove }[];
  /** Exam: the clock ran out before it was handed in. */
  late?: boolean;
  /** Exam: another tab handed it in first, with these answers. */
  elsewhere?: boolean;
  /** Already in the history of this browser or account. */
  recorded?: boolean;
}

/**
 * This tab keeps one round per mode, under the name of the mode. The shared copy
 * has the time it opened in its name, so two rounds of the same mode, or a new one
 * started over one left halfway, never take each other's place.
 */
const PREFIX = 'qm.rodada.';
const shared = (r: Pick<SavedRound, 'slot' | 'at'>) => `${PREFIX}${r.slot}~${r.at}`;
/** Tickets are good for a day on the server. */
const MAX_AGE = 23 * 3600_000;

function parse(raw: string | null): SavedRound | null {
  try {
    const r = JSON.parse(raw ?? 'null') as SavedRound | null;
    return r && Array.isArray(r.questions) && r.questions.length && r.answers.length === r.questions.length && Date.now() - r.at < MAX_AGE ? r : null;
  } catch {
    return null;
  }
}

function each(run: (s: Storage) => void) {
  for (const s of ['sessionStorage', 'localStorage'] as const)
    try {
      run(window[s]);
    } catch {
      // Storage blocked or full: the round goes on, it just will not survive a refresh.
    }
}

export function saveRound(r: SavedRound) {
  keepHere(r);
  each(s => {
    if (s !== window.localStorage) return;
    // Rounds saved before each one had its own place.
    if (parse(s.getItem(PREFIX + r.slot))?.at === r.at) s.removeItem(PREFIX + r.slot);
    s.setItem(shared(r), JSON.stringify(r));
  });
}
/** Finished rounds beyond this many are forgotten, oldest first. */
const KEEP_DONE = 12;
/** Makes room: what is too old to be handed in, and the oldest of what is already over. */
export function tidyRounds() {
  each(s => {
    if (s !== window.localStorage) return;
    const all = sharedKeys().map(k => ({ k, r: parse(s.getItem(k)) }));
    const over = all.filter(x => x.r?.done).sort((a, b) => b.r!.at - a.r!.at).slice(KEEP_DONE);
    for (const { k } of [...all.filter(x => !x.r), ...over]) s.removeItem(k);
  });
}
const sharedKeys = () => Object.keys(localStorage).filter(k => k.startsWith(PREFIX));
/**
 * The same round open in another tab moved on. Returns what this tab should show,
 * or null to stay as it is: a different round, or one that is behind this one.
 */
export function follow(mine: SavedRound, raw: string | null): SavedRound | null {
  const r = parse(raw);
  if (!r?.ticket || r.ticket !== mine.ticket) return null;
  const seen = (x: SavedRound) => x.revealed.filter(Boolean).length;
  if ((mine.done && !r.done) || seen(r) < seen(mine)) return null;
  // Each tab keeps its own place until the round is over.
  return { ...r, index: r.done ? r.index : mine.index };
}

export function keepHere(r: SavedRound) {
  try {
    sessionStorage.setItem(PREFIX + r.slot, JSON.stringify(r));
  } catch {
    // Storage blocked: the round goes on in memory.
  }
}
export const isShared = (key: string | null, r: SavedRound) => key === shared(r);

/** Forgets one round, or every round of that mode when `at` is left out. */
export function dropRound(slot: string, at?: number) {
  if (at === undefined || readHere(slot)?.at === at) forgetHere(slot);
  each(s => {
    if (s !== window.localStorage) return;
    for (const k of sharedKeys()) {
      const mine = k === PREFIX + slot || k.startsWith(`${PREFIX}${slot}~`);
      if (mine && (at === undefined || parse(s.getItem(k))?.at === at)) s.removeItem(k);
    }
  });
}
/** This tab is no longer in the round; the shared copy stays. */
export function forgetHere(slot: string) {
  try {
    sessionStorage.removeItem(PREFIX + slot);
  } catch {
    // Nothing kept, nothing to forget.
  }
}

/** Finished rounds the server has not counted yet: the connection dropped, or there was no account. This tab's own is left for the page that shows it. */
export function readUnsent(): SavedRound[] {
  try {
    return sharedKeys()
      .map(k => parse(localStorage.getItem(k)))
      .filter((r): r is SavedRound => !!r && r.done && !!r.ticket && r.mode !== 'desafio' && readHere(r.slot)?.at !== r.at);
  } catch {
    return [];
  }
}

/** The round this tab was in the middle of. */
export function readHere(slot: string): SavedRound | null {
  try {
    return parse(sessionStorage.getItem(PREFIX + slot));
  } catch {
    return null;
  }
}

/** Rounds left halfway in this browser, newest first. */
export function readWaiting(): SavedRound[] {
  try {
    return sharedKeys()
      .map(k => parse(localStorage.getItem(k)))
      .filter((r): r is SavedRound => !!r && !r.done && r.answers.some(a => a !== null))
      .sort((a, b) => b.at - a.at);
  } catch {
    return [];
  }
}
