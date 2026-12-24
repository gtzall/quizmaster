import type { Nivel } from './nivel';

export const ENEM_AREAS = [
  'linguagens',
  'ciencias-humanas',
  'ciencias-natureza',
  'matematica',
] as const;

export type EnemArea = (typeof ENEM_AREAS)[number];
export type Area = EnemArea | 'geral';
export type QuestionSource = 'enem' | 'opentdb' | 'local' | 'user';

export const AREA_LABEL: Record<Area, string> = {
  linguagens: 'Linguagens',
  'ciencias-humanas': 'Ciências Humanas',
  'ciencias-natureza': 'Ciências da Natureza',
  matematica: 'Matemática',
  geral: 'Conhecimentos gerais',
};

export interface Alternative {
  letter: string;
  text: string;
  /** Absolute https URL of an image alternative, when the option is a picture. */
  image: string | null;
}

/** The one shape every question source is normalised into. */
export interface Question {
  id: string;
  source: QuestionSource;
  /** Human label, e.g. "ENEM 2022, Ciências da Natureza". */
  sourceLabel: string;
  year: number | null;
  area: Area;
  lang: 'pt' | 'en';
  /** Supporting text in a tiny Markdown subset (paragraphs, bold, italic, images). */
  context: string;
  /** The actual question line shown right above the alternatives. */
  prompt: string;
  alternatives: Alternative[];
  /** Index into alternatives. */
  correct: number;
  explanation: string | null;
  /** There is an explanation written, and the owner has not read it yet. */
  review?: boolean;
  /** Topic id from topics.ts, filled in when a round opens. */
  topic?: string;
  /** ENEM only, from INEP's statistics. */
  level?: Nivel;
}

export function isEnemArea(value: string): value is EnemArea {
  return (ENEM_AREAS as readonly string[]).includes(value);
}

export const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;
