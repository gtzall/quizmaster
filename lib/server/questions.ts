import { duelQuestions } from '../questions/duel';
import { fetchEnemYear, KNOWN_YEARS } from '../questions/enem';
import { LOCAL_QUESTIONS } from '../questions/local';
import { sample, sampleEvenly } from '../questions/sample';
import { fetchTriviaPool } from '../questions/trivia';
import { ENEM_AREAS, type EnemArea, type Question } from '../questions/types';

export type SourceRequest =
  | {
      source: 'enem';
      year: number | 'any';
      area: EnemArea | 'todas';
      count: number;
    }
  | { source: 'duelo'; area: EnemArea | 'todas'; count: number }
  | { source: 'opentdb'; count: number }
  | { source: 'local'; count: number };

export interface QuestionSet {
  questions: Question[];
  /** Set when the API failed and the local set was used instead. */
  notice: string | null;
}

const areaOrder = (q: Question) => ENEM_AREAS.indexOf(q.area as EnemArea);
const indexOf = (q: Question) => Number(q.id.split('-')[2] ?? 0);

function fallback(
  count: number,
  area: EnemArea | 'todas' | null,
  why: string
): QuestionSet {
  const pool =
    area && area !== 'todas'
      ? LOCAL_QUESTIONS.filter(q => q.area === area)
      : LOCAL_QUESTIONS;
  return { questions: sample(pool, count), notice: why };
}

export async function loadQuestions(req: SourceRequest): Promise<QuestionSet> {
  const count = Math.max(1, Math.min(90, Math.floor(req.count)));
  if (req.source === 'local')
    return { questions: sample(LOCAL_QUESTIONS, count), notice: null };

  if (req.source === 'duelo')
    return { questions: duelQuestions(req.area, count), notice: null };

  if (req.source === 'opentdb') {
    try {
      return {
        questions: sample(await fetchTriviaPool(Math.random), count),
        notice: null,
      };
    } catch {
      return fallback(
        count,
        null,
        'O Open Trivia DB não respondeu. Mostrando o banco local do QuizMaster.'
      );
    }
  }

  const year =
    req.year === 'any'
      ? KNOWN_YEARS[Math.floor(Math.random() * KNOWN_YEARS.length)]
      : req.year;
  try {
    const all = await fetchEnemYear(year);
    const pool =
      req.area === 'todas' ? all : all.filter(q => q.area === req.area);
    if (pool.length === 0) throw new Error('empty');
    const picked =
      req.area === 'todas'
        ? sampleEvenly(pool, q => q.area, count)
        : sample(pool, count);
    // Keep the real exam order: by area, then by question number.
    picked.sort(
      (a, b) => areaOrder(a) - areaOrder(b) || indexOf(a) - indexOf(b)
    );
    return { questions: picked, notice: null };
  } catch {
    return fallback(
      count,
      req.area,
      'A API do ENEM não respondeu agora. Mostrando o banco local do QuizMaster.'
    );
  }
}
