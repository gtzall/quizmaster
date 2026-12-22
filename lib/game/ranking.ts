import type { BadgeId } from '@/components/cast/data';
import type { CharacterId } from '@/components/cast/types';
import type { Area } from '../questions/types';
import { BOT_PROFILES, DIFFICULTIES, type Difficulty } from './bot';

/** Rules of the ranking. Pure, so the page and the server say the same thing. */

export const POINTS_PER_HIT = 10;
/** Nobody reads and answers faster than this; the rest of the hits do not count. */
export const MIN_MS_PER_HIT = 3000;
export const MAX_HITS_PER_DAY = 200;
/** Robots keep the ranking company until this many people are in it. */
export const ROBOTS_UNTIL = 8;
export const ROBOT_QUESTIONS_PER_DAY = 10;
/** The robots start with the ranking, so the first year is a fair race. */
const ROBOTS_SINCE = '2026-12-21';

export const PERIODS = ['semana', 'mes', 'ano'] as const;
export type Period = (typeof PERIODS)[number];
export const PERIOD_LABEL: Record<Period, string> = { semana: 'Semana', mes: 'Mês', ano: 'Ano' };

/** Points per calendar day in São Paulo, "2026-12-21": 80. */
export type Days = Record<string, number>;

const calendar = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });
export const dayOf = (at: Date | number) => calendar.format(at);

const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hourCycle: 'h23' });
export const hourOf = (at: Date | number) => Number(clock.format(at));

export const shiftDay = (day: string, by: number) => new Date(Date.parse(`${day}T12:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10);

/** First day of the week (Monday), month or year that `today` is in. */
export function periodStart(period: Period, today: string): string {
  if (period === 'ano') return `${today.slice(0, 4)}-01-01`;
  if (period === 'mes') return `${today.slice(0, 7)}-01`;
  return shiftDay(today, -((new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7));
}

export function periodPoints(days: Days, period: Period, today: string): number {
  const start = periodStart(period, today);
  let sum = 0;
  for (const [day, points] of Object.entries(days)) if (day >= start && day <= today) sum += points;
  return sum;
}

/** Days in a row with a round, ending today or yesterday. */
export function streak(days: Days, today: string): number {
  let day = today in days ? today : shiftDay(today, -1);
  let n = 0;
  for (; day in days; day = shiftDay(day, -1)) n++;
  return n;
}

export interface Runner {
  /** Nickname, unique. The only name anyone else ever sees. */
  nick: string;
  /** Character id from the cast. */
  look: CharacterId;
  worn: BadgeId | null;
  points: Record<Period, number>;
  robot?: true;
  you?: true;
}

export interface Placed extends Omit<Runner, 'points'> {
  points: number;
  /** Ties share a position: 1, 2, 2, 4. */
  position: number;
}

export type Board = Record<Period, Placed[]>;

export function robotRunners(today: string): Runner[] {
  return DIFFICULTIES.map((d: Difficulty) => {
    const points = (period: Period) => {
      const start = periodStart(period, today);
      const from = start > ROBOTS_SINCE ? start : ROBOTS_SINCE;
      const days = Math.max(0, Math.round((Date.parse(today) - Date.parse(from)) / 86_400_000) + 1);
      return Math.round(days * ROBOT_QUESTIONS_PER_DAY * BOT_PROFILES[d].accuracy) * POINTS_PER_HIT;
    };
    return { nick: BOT_PROFILES[d].name, look: BOT_PROFILES[d].name.toLowerCase() as CharacterId, worn: null, robot: true, points: { semana: points('semana'), mes: points('mes'), ano: points('ano') } };
  });
}

/** Highest first. People with zero points stay in, at the end. */
export function place(runners: readonly Runner[], period: Period): Placed[] {
  const sorted = [...runners].sort((a, b) => b.points[period] - a.points[period] || a.nick.localeCompare(b.nick, 'pt-BR'));
  let position = 0;
  return sorted.map((r, i) => {
    if (i === 0 || r.points[period] !== sorted[i - 1].points[period]) position = i + 1;
    return { ...r, points: r.points[period], position };
  });
}

const HEAD = 60;
const AROUND = 12;
/** The top of the list and the people around you, for long rankings. */
export function windowed(list: Placed[]): Placed[] {
  const me = list.findIndex(p => p.you);
  return list.filter((_, i) => i < HEAD || (me >= 0 && Math.abs(i - me) <= AROUND));
}

/** What one finished round says to the badge rules. */
export interface RoundFacts {
  mode: string;
  total: number;
  answered: number;
  correct: number;
  /** Longest line of right answers in it. */
  run: number;
  /** Handed in before the exam clock ran out. */
  inTime: boolean;
  /** Hour of the day in São Paulo when it ended. */
  hour: number;
  byArea: Partial<Record<Area, { correct: number; total: number }>>;
  /** Right answers of the robot, in a duel. */
  robot?: { who: Difficulty; correct: number };
}
