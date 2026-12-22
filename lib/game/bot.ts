import type { RobotId } from '@/components/cast/types';
import type { Question } from '../questions/types';
import type { Rng } from '../questions/sample';

export const DIFFICULTIES = ['facil', 'medio', 'dificil'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export interface BotProfile {
  look: RobotId;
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
    name: 'Tilt',
    look: 'tilt',
    label: 'Fácil',
    accuracy: 0.45,
    minMs: 9000,
    maxMs: 16000,
  },
  medio: {
    name: 'Chip',
    look: 'chip',
    label: 'Médio',
    accuracy: 0.65,
    minMs: 6000,
    maxMs: 12000,
  },
  dificil: {
    name: 'Titã',
    look: 'tita',
    label: 'Difícil',
    accuracy: 0.85,
    minMs: 3500,
    maxMs: 8000,
  },
};

/** Base round. Longer questions get more time, see roundLimit. */
export const ROUND_MS = 20_000;
export const MAX_ROUND_MS = 45_000;
export const ROUNDS = 10;
export const BASE_POINTS = 100;
export const MAX_SPEED_BONUS = 50;

/**
 * Time for one question: 12 s to think plus the reading time at 20 characters
 * a second, in steps of 5 s.
 */
export function roundLimit(q: Question): number {
  const chars = q.context.length + q.prompt.length + q.alternatives.reduce((n, a) => n + a.text.length, 0);
  const s = Math.round((12 + chars / 20) / 5) * 5;
  return Math.max(ROUND_MS, Math.min(MAX_ROUND_MS, s * 1000));
}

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
  rng: Rng,
  limitMs = ROUND_MS
): BotMove {
  const p = BOT_PROFILES[difficulty];
  // The bot reads too: its time stretches with the round.
  const timeMs = Math.round(((p.minMs + rng() * (p.maxMs - p.minMs)) * limitMs) / ROUND_MS);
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
