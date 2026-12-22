import { normaliseEnem, safeImageUrl } from '@/lib/questions/enem';
import { normaliseTrivia } from '@/lib/questions/trivia';
import { seeded } from '@/lib/questions/sample';

const alt = (letter: string, text: string, isCorrect = false, file: string | null = null) => ({ letter, text, file, isCorrect });

const raw = {
  index: 140,
  discipline: 'matematica',
  language: null,
  year: 2022,
  context: 'Foram convidadas 32 equipes.',
  files: ['https://enem.dev/2022/questions/140/a.png'],
  correctAlternative: 'B',
  alternativesIntroduction: 'O número mínimo de dias é',
  alternatives: [alt('A', '22.'), alt('B', '25.', true), alt('C', '28.'), alt('D', '48.'), alt('E', '64.')],
};

describe('normaliseEnem', () => {
  it('maps a real API question to Question with source label', () => {
    const q = normaliseEnem(raw)!;
    expect(q.id).toBe('enem-2022-140');
    expect(q.sourceLabel).toBe('ENEM 2022, Matemática');
    expect(q.correct).toBe(1);
    expect(q.alternatives).toHaveLength(5);
    expect(q.context).toContain('![](https://enem.dev/2022/questions/140/a.png)');
  });

  it('keeps English and drops the Spanish variant', () => {
    expect(normaliseEnem({ ...raw, discipline: 'linguagens', language: 'espanhol' })).toBeNull();
    expect(normaliseEnem({ ...raw, index: 3, discipline: 'linguagens', language: 'ingles' })!.sourceLabel).toBe('ENEM 2022, Linguagens (Inglês)');
  });

  it('rejects questions without a valid answer or area', () => {
    expect(normaliseEnem({ ...raw, correctAlternative: null })).toBeNull();
    expect(normaliseEnem({ ...raw, correctAlternative: 'Z' })).toBeNull();
    expect(normaliseEnem({ ...raw, discipline: 'astrologia' })).toBeNull();
    expect(normaliseEnem({ ...raw, alternatives: 'nope' })).toBeNull();
  });

  it('accepts image-only alternatives but only from enem.dev', () => {
    const q = normaliseEnem({ ...raw, alternatives: [alt('A', '', false, 'https://enem.dev/x.png'), alt('B', 'ok', true)] })!;
    expect(q.alternatives[0].image).toBe('https://enem.dev/x.png');
    expect(normaliseEnem({ ...raw, alternatives: [alt('A', '', false, 'https://evil.com/x.png'), alt('B', 'ok', true)] })).toBeNull();
  });

  it('safeImageUrl blocks other hosts and schemes', () => {
    expect(safeImageUrl('javascript:alert(1)')).toBeNull();
    expect(safeImageUrl('http://enem.dev/a.png')).toBeNull();
    expect(safeImageUrl('https://enem.dev.evil.com/a.png')).toBeNull();
  });
});

describe('normaliseTrivia', () => {
  it('decodes url3986 fields and keeps the right answer index', () => {
    const q = normaliseTrivia(
      {
        category: 'Science%20%26%20Nature',
        question: 'What%20is%20the%20SI%20unit%20of%20time%3F',
        correct_answer: 'Second',
        incorrect_answers: ['Minute', 'Hour', 'Day'],
      },
      seeded(1)
    )!;
    expect(q.prompt).toBe('What is the SI unit of time?');
    expect(q.alternatives[q.correct].text).toBe('Second');
    expect(q.lang).toBe('en');
    expect(q.sourceLabel).toBe('Open Trivia DB, Science & Nature (em inglês)');
  });

  it('rejects broken entries', () => {
    expect(normaliseTrivia({ question: 'x', correct_answer: 'y', incorrect_answers: [] }, seeded(1))).toBeNull();
    expect(normaliseTrivia({ question: '%E0%A4%A', correct_answer: 'y', incorrect_answers: ['z'] }, seeded(1))).toBeNull();
  });
});
