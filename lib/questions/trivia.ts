import { LETTERS, type Question } from './types';
import { shuffle, type Rng } from './sample';

// encode=url3986 avoids HTML entities: every field is percent-encoded instead.
const URL_POOL =
  'https://opentdb.com/api.php?amount=50&type=multiple&encode=url3986';

export interface RawTrivia {
  category?: unknown;
  difficulty?: unknown;
  question?: unknown;
  correct_answer?: unknown;
  incorrect_answers?: unknown;
}

function decode(v: unknown): string {
  if (typeof v !== 'string') return '';
  try {
    return decodeURIComponent(v).trim();
  } catch {
    return '';
  }
}

/** Open Trivia DB question to our Question. Options are shuffled with the given rng. */
export function normaliseTrivia(raw: RawTrivia, rng: Rng): Question | null {
  const prompt = decode(raw.question);
  const right = decode(raw.correct_answer);
  const wrong = Array.isArray(raw.incorrect_answers)
    ? raw.incorrect_answers.map(decode).filter(Boolean)
    : [];
  if (!prompt || !right || wrong.length < 1) return null;
  const options = shuffle([right, ...wrong], rng);
  const category = decode(raw.category);
  let hash = 0;
  for (const ch of prompt) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return {
    id: `otdb-${(hash >>> 0).toString(36)}`,
    source: 'opentdb',
    sourceLabel: `Open Trivia DB${category ? `, ${category}` : ''} (em inglês)`,
    year: null,
    area: 'geral',
    lang: 'en',
    context: '',
    prompt,
    alternatives: options.map((text, i) => ({
      letter: LETTERS[i],
      text,
      image: null,
    })),
    correct: options.indexOf(right),
    explanation: null,
  };
}

// The API answers rate limits with HTTP 200 and response_code 5, so the Next
// fetch cache would keep the error. shortcut: per-instance memory cache, move to
// a shared cache if traffic grows.
let cached: { at: number; raw: RawTrivia[] } | null = null;

/** A pool of 50 questions, reused for an hour (the API allows one call per 5 s per IP). */
export async function fetchTriviaPool(rng: Rng): Promise<Question[]> {
  if (!cached || Date.now() - cached.at > 3600_000) {
    const res = await fetch(URL_POOL, {
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`opentdb ${res.status}`);
    const data = (await res.json()) as {
      response_code?: unknown;
      results?: unknown;
    };
    if (data.response_code !== 0 || !Array.isArray(data.results))
      throw new Error('opentdb empty');
    cached = { at: Date.now(), raw: data.results as RawTrivia[] };
  }
  return cached.raw
    .map(r => normaliseTrivia(r, rng))
    .filter((q): q is Question => !!q);
}
