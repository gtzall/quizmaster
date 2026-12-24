import { AREA_LABEL, isEnemArea, type EnemArea, type Question } from './types';

const API = 'https://api.enem.dev/v1';
const TIMEOUT_MS = 8000;
const DAY = 60 * 60 * 24;

/** Years confirmed on api.enem.dev on 2026-12-11; used when the exams list cannot be fetched. */
export const KNOWN_YEARS = [
  2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2014, 2013, 2012, 2011,
  2010, 2009,
];

export interface RawEnemAlternative {
  letter?: unknown;
  text?: unknown;
  file?: unknown;
  isCorrect?: unknown;
}

export interface RawEnemQuestion {
  index?: unknown;
  discipline?: unknown;
  language?: unknown;
  year?: unknown;
  context?: unknown;
  files?: unknown;
  correctAlternative?: unknown;
  alternativesIntroduction?: unknown;
  alternatives?: unknown;
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** Only images hosted by the ENEM API are rendered. */
export function safeImageUrl(v: unknown): string | null {
  const s = str(v);
  if (!s) return null;
  try {
    const url = new URL(s);
    return url.protocol === 'https:' && /(^|\.)enem\.dev$/.test(url.hostname)
      ? url.href
      : null;
  } catch {
    return null;
  }
}

/**
 * The area by where the question sits in the booklet. The API files about 130
 * questions under another area; the order of the exam never lies.
 */
export function areaByPlace(year: number, index: number): EnemArea {
  const order: EnemArea[] =
    year >= 2017
      ? ['linguagens', 'ciencias-humanas', 'ciencias-natureza', 'matematica']
      : year === 2009
        ? ['ciencias-natureza', 'ciencias-humanas', 'linguagens', 'matematica']
        : ['ciencias-humanas', 'ciencias-natureza', 'linguagens', 'matematica'];
  return order[Math.min(3, Math.floor((index - 1) / 45))];
}

/**
 * Turns one api.enem.dev question into our Question, or null when it is not
 * playable (annulled, missing answer, the Spanish variant, broken options).
 */
export function normaliseEnem(raw: RawEnemQuestion): Question | null {
  const discipline = str(raw.discipline);
  const year = typeof raw.year === 'number' ? raw.year : NaN;
  const index = typeof raw.index === 'number' ? raw.index : NaN;
  if (
    !isEnemArea(discipline) ||
    !Number.isInteger(year) ||
    !Number.isInteger(index)
  )
    return null;
  const language = str(raw.language);
  // Questions 1 to 5 exist twice (English and Spanish); we keep the English one.
  if (language && language !== 'ingles') return null;
  if (!Array.isArray(raw.alternatives)) return null;

  const alternatives = (raw.alternatives as RawEnemAlternative[]).map(a => ({
    letter: str(a.letter).toUpperCase(),
    text: str(a.text),
    image: safeImageUrl(a.file),
  }));
  if (
    alternatives.length < 2 ||
    alternatives.some(a => !a.letter || (!a.text && !a.image))
  )
    return null;

  const correctLetter = str(raw.correctAlternative).toUpperCase();
  const correct = alternatives.findIndex(a => a.letter === correctLetter);
  if (correct < 0) return null;

  let context = str(raw.context);
  // Some questions list images only in `files`, without referencing them in the text.
  const files = Array.isArray(raw.files)
    ? raw.files.map(safeImageUrl).filter((u): u is string => !!u)
    : [];
  for (const f of files) if (!context.includes(f)) context += `\n\n![](${f})`;

  const prompt = str(raw.alternativesIntroduction);
  if (!context && !prompt) return null;

  const area = areaByPlace(year, index);
  const langNote = language === 'ingles' ? ' (Inglês)' : '';
  return {
    id: `enem-${year}-${index}${language ? `-${language}` : ''}`,
    source: 'enem',
    sourceLabel: `ENEM ${year}, ${AREA_LABEL[area]}${langNote}`,
    year,
    area,
    lang: 'pt',
    context: context.trim(),
    prompt,
    alternatives,
    correct,
    explanation: null,
  };
}

async function getJSON(url: string): Promise<unknown> {
  const res = await fetch(url, {
    next: { revalidate: DAY },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`enem.dev ${res.status}`);
  return res.json();
}

export async function fetchEnemYears(): Promise<number[]> {
  try {
    const data = await getJSON(`${API}/exams`);
    if (!Array.isArray(data)) return KNOWN_YEARS;
    const years = data
      .map(e =>
        e && typeof e === 'object' ? (e as { year?: unknown }).year : null
      )
      .filter((y): y is number => typeof y === 'number')
      .sort((a, b) => b - a);
    return years.length ? years : KNOWN_YEARS;
  } catch {
    return KNOWN_YEARS;
  }
}

/** Whole exam of one year, cached for a day by the Next data cache. */
export async function fetchEnemYear(year: number): Promise<Question[]> {
  // Its pages overlap: questions 50, 100 and 150 come twice.
  const out = new Map<string, Question>();
  // The API pages at most 50 per call; an exam has 185 entries.
  for (let offset = 0; offset < 250; offset += 50) {
    const data = (await getJSON(
      `${API}/exams/${year}/questions?limit=50&offset=${offset}`
    )) as { questions?: unknown; metadata?: { hasMore?: unknown } };
    const list = Array.isArray(data.questions)
      ? (data.questions as RawEnemQuestion[])
      : [];
    for (const raw of list) {
      const q = normaliseEnem(raw);
      if (q) out.set(q.id, q);
    }
    if (data.metadata?.hasMore !== true) break;
  }
  // Loaded here so the table stays out of the browser, which reads other things from this file.
  const { comInep } = await import('./niveis');
  return [...out.values()].map(comInep);
}
