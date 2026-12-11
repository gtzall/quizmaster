import type { Question } from '../questions/types';
import type { Rng } from '../questions/sample';

export const DIFFICULTIES = ['facil', 'medio', 'dificil'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export interface BotProfile {
  name: string;
  label: string;
  /** Chance of answering correctly. */
  accuracy: number;
  /** Answer time range in milliseconds. */
  minMs: number;
  maxMs: number;
}

export const BOT_PROFILES: Record<Difficulty, BotProfile> = {
  facil: {
    name: 'Rabisco',
    label: 'Fácil',
    accuracy: 0.45,
    minMs: 9000,
    maxMs: 16000,
  },
  medio: {
    name: 'Grafite',
    label: 'Médio',
    accuracy: 0.65,
    minMs: 6000,
    maxMs: 12000,
  },
  dificil: {
    name: 'Nanquim',
    label: 'Difícil',
    accuracy: 0.85,
    minMs: 3500,
    maxMs: 8000,
  },
};

export const ROUND_MS = 20_000;
export const ROUNDS = 10;
export const BASE_POINTS = 100;
export const MAX_SPEED_BONUS = 50;

export interface BotMove {
  choice: number;
  timeMs: number;
  correct: boolean;
}

/**
 * Decides the bot's move for a round before the round starts, so it never
 * reacts to what the player does.
 */
export function botMove(
  q: Question,
  difficulty: Difficulty,
  rng: Rng
): BotMove {
  const p = BOT_PROFILES[difficulty];
  const timeMs = Math.round(p.minMs + rng() * (p.maxMs - p.minMs));
  const correct = rng() < p.accuracy;
  if (correct) return { choice: q.correct, timeMs, correct };
  const wrong = q.alternatives.map((_, i) => i).filter(i => i !== q.correct);
  return {
    choice: wrong[Math.floor(rng() * wrong.length)],
    timeMs,
    correct: false,
  };
}

/** Same rule for both sides: 100 for a right answer plus up to 50 for speed. */
export function roundPoints(
  correct: boolean,
  timeMs: number,
  limitMs = ROUND_MS
): number {
  if (!correct) return 0;
  const left = Math.max(0, Math.min(limitMs, limitMs - timeMs));
  return BASE_POINTS + Math.round((MAX_SPEED_BONUS * left) / limitMs);
}

export type Outcome = 'win' | 'loss' | 'draw';

export function duelOutcome(player: number, bot: number): Outcome {
  return player === bot ? 'draw' : player > bot ? 'win' : 'loss';
}
