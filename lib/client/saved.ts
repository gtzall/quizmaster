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

const PREFIX = 'qm.rodada.';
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

export const saveRound = (r: SavedRound) => each(s => s.setItem(PREFIX + r.slot, JSON.stringify(r)));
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
export const isSlot = (key: string | null, slot: string) => key === PREFIX + slot;

export const dropRound = (slot: string) => each(s => s.removeItem(PREFIX + slot));

/** Finished rounds the server has not counted yet: the connection dropped, or there was no account. This tab's own is left for the page that shows it. */
export function readUnsent(): SavedRound[] {
  try {
    return Object.keys(localStorage)
      .filter(k => k.startsWith(PREFIX) && !sessionStorage.getItem(k))
      .map(k => parse(localStorage.getItem(k)))
      .filter((r): r is SavedRound => !!r && r.done && !!r.ticket && r.mode !== 'desafio');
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
    return Object.keys(localStorage)
      .filter(k => k.startsWith(PREFIX))
      .map(k => parse(localStorage.getItem(k)))
      .filter((r): r is SavedRound => !!r && !r.done && r.answers.some(a => a !== null))
      .sort((a, b) => b.at - a.at);
  } catch {
    return [];
  }
}
