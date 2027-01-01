import { DUEL_POOL, duelQuestions } from '../questions/duel';
import { fetchEnemYear, KNOWN_YEARS } from '../questions/enem';
import { EXPLAINED, explainedPart } from '../questions/explicadas';
import { LOCAL_QUESTIONS } from '../questions/local';
import { sample, sampleEvenly } from '../questions/sample';
import { NOME_NIVEL, type Nivel } from '../questions/nivel';
import type { Topic } from '../questions/topics';
import { topicOf } from '../questions/topicOf';
import { fetchTriviaPool } from '../questions/trivia';
import { ENEM_AREAS, type EnemArea, type Question } from '../questions/types';

export type SourceRequest =
  | {
      source: 'enem';
      year: number | 'any';
      area: EnemArea | 'todas';
      count: number;
    }
  | { source: 'assunto'; topic: Topic; count: number }
  | { source: 'nivel'; level: Nivel; area: EnemArea | 'todas'; topic?: Topic; year: number | 'any'; count: number }
  | { source: 'primeiras'; part: number; count: number }
  | { source: 'revisao'; ids: string[]; count: number }
  | { source: 'favoritas'; ids: string[]; count: number }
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

/** Finds questions again by id, in the order asked. The ones that cannot be found are left out. */
export async function questionsById(ids: readonly string[]): Promise<Question[]> {
  const byId = new Map<string, Question>([...LOCAL_QUESTIONS, ...DUEL_POOL, ...EXPLAINED].map(q => [q.id, q]));
  const years = new Set(ids.filter(id => !byId.has(id) && id.startsWith('enem-')).map(id => Number(id.split('-')[1])));
  const exams = await Promise.all([...years].filter(y => KNOWN_YEARS.includes(y)).map(y => fetchEnemYear(y).catch(() => [])));
  for (const q of exams.flat()) if (!byId.has(q.id)) byId.set(q.id, q);
  return ids.map(id => byId.get(id)).filter((q): q is Question => !!q);
}

/** Questions on one topic, from a few exams. Filled up with the same area when they run out. */
async function topicQuestions(topic: Topic, count: number): Promise<Question[]> {
  const exams = await Promise.all(sample(KNOWN_YEARS, 5).map(y => fetchEnemYear(y).catch(() => [])));
  const area = [...exams.flat(), ...LOCAL_QUESTIONS].filter(q => q.area === topic.area);
  const on = sample(area.filter(q => topicOf(q)?.id === topic.id), count);
  const taken = new Set(on.map(q => q.id));
  return [...on, ...sample(area.filter(q => !taken.has(q.id)), count - on.length)];
}

export async function loadQuestions(req: SourceRequest): Promise<QuestionSet> {
  const count = Math.max(1, Math.min(90, Math.floor(req.count)));
  if (req.source === 'local')
    return { questions: sample(LOCAL_QUESTIONS, count), notice: null };

  if (req.source === 'primeiras') return { questions: explainedPart(req.part).slice(0, count), notice: null };

  if (req.source === 'revisao' || req.source === 'favoritas') return { questions: (await questionsById(req.ids)).slice(0, count), notice: null };

  if (req.source === 'assunto') {
    const questions = await topicQuestions(req.topic, count);
    const on = questions.filter(q => topicOf(q)?.id === req.topic.id).length;
    return { questions, notice: on < questions.length ? `Achamos ${on} sobre este assunto. As outras são da mesma área.` : null };
  }

  if (req.source === 'nivel') {
    const years = req.year === 'any' ? sample(KNOWN_YEARS, req.topic ? 8 : 5) : [req.year];
    const exams = await Promise.all(years.map(y => fetchEnemYear(y).catch(() => [])));
    if (!exams.some(e => e.length)) return { questions: [], notice: 'A API do ENEM não respondeu agora. Tente de novo daqui a pouco.' };
    const pool = exams.flat().filter(q => q.level === req.level && (req.area === 'todas' || q.area === req.area) && (!req.topic || topicOf(q)?.id === req.topic.id));
    const questions = req.area === 'todas' ? sampleEvenly(pool, q => q.area, count) : sample(pool, count);
    return { questions, notice: questions.length < count ? `Com esse filtro achamos ${questions.length} de nível ${NOME_NIVEL[req.level].toLowerCase()}.` : null };
  }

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
