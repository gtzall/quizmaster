import { BOT_PROFILES, botMove, duelOutcome, MAX_ROUND_MS, roundLimit, roundPoints, ROUND_MS, ROUNDS } from '@/lib/game/bot';
import { examDurationSeconds, formatClock, scoreExam } from '@/lib/game/scoring';
import { computeStats, mergeHistory } from '@/lib/game/stats';
import { DUEL_AREAS, DUEL_POOL, duelQuestions } from '@/lib/questions/duel';
import { LOCAL_QUESTIONS } from '@/lib/questions/local';
import { sampleEvenly, seeded } from '@/lib/questions/sample';
import type { Attempt } from '@/lib/validation';

const qs = LOCAL_QUESTIONS.slice(0, 6);

describe('scoreExam', () => {
  it('counts right, wrong and blank answers per area', () => {
    const answers = qs.map((q, i) => (i === 0 ? null : i % 2 ? q.correct : (q.correct + 1) % q.alternatives.length));
    const r = scoreExam(qs, answers);
    expect(r.total).toBe(6);
    expect(r.unanswered).toBe(1);
    expect(r.correct).toBe(3);
    const sum = Object.values(r.byArea).reduce((s, a) => s + a!.total, 0);
    expect(sum).toBe(6);
  });

  it('times the exam like ENEM', () => {
    expect(examDurationSeconds(LOCAL_QUESTIONS.filter(q => q.area === 'matematica'))).toBe(5 * 200);
    expect(formatClock(3725)).toBe('1:02:05');
    expect(formatClock(-3)).toBe('00:00');
  });
});

describe('bot', () => {
  it('hits close to its accuracy and answers inside its time window', () => {
    for (const [diff, p] of Object.entries(BOT_PROFILES)) {
      const rng = seeded(42);
      let hits = 0;
      for (let i = 0; i < 4000; i++) {
        const q = LOCAL_QUESTIONS[i % LOCAL_QUESTIONS.length];
        const m = botMove(q, diff as keyof typeof BOT_PROFILES, rng);
        expect(m.timeMs).toBeGreaterThanOrEqual(p.minMs);
        expect(m.timeMs).toBeLessThanOrEqual(p.maxMs);
        expect(m.timeMs).toBeLessThan(ROUND_MS);
        expect(m.correct).toBe(m.choice === q.correct);
        if (m.correct) hits++;
      }
      expect(Math.abs(hits / 4000 - p.accuracy)).toBeLessThan(0.03);
    }
  });

  it('scores both sides with the same rule', () => {
    expect(roundPoints(false, 1000)).toBe(0);
    expect(roundPoints(true, 0)).toBe(150);
    expect(roundPoints(true, ROUND_MS)).toBe(100);
    expect(roundPoints(true, ROUND_MS / 2)).toBe(125);
    expect(roundPoints(true, 99_999)).toBe(100);
    expect(duelOutcome(300, 300)).toBe('draw');
    expect(duelOutcome(301, 300)).toBe('win');
  });
});

describe('duel questions', () => {
  it('are all short, text only and complete', () => {
    expect(DUEL_POOL.filter(q => q.source === 'enem')).toHaveLength(49);
    for (const q of DUEL_POOL) {
      expect(q.context.length + q.prompt.length).toBeLessThanOrEqual(400);
      expect(q.context).not.toContain('![');
      expect(q.prompt.length).toBeGreaterThan(0);
      for (const a of q.alternatives) expect(a.text.length > 0 && a.text.length <= 60 && !a.image).toBe(true);
    }
  });
  it('fill a whole duel in every area on offer, without repeats', () => {
    for (const area of ['todas' as const, ...DUEL_AREAS])
      expect(new Set(duelQuestions(area, ROUNDS, seeded(7)).map(q => q.id)).size).toBe(ROUNDS);
  });
  it('get time to be read, and the bot stays inside it', () => {
    for (const q of DUEL_POOL) {
      const limit = roundLimit(q);
      expect(limit).toBeGreaterThanOrEqual(ROUND_MS);
      expect(limit).toBeLessThanOrEqual(MAX_ROUND_MS);
      expect(botMove(q, 'facil', () => 0.999, limit).timeMs).toBeLessThan(limit);
    }
  });
});

describe('sampleEvenly', () => {
  it('spreads picks across groups', () => {
    const picked = sampleEvenly(LOCAL_QUESTIONS, q => q.area, 8, seeded(3));
    const counts = new Map<string, number>();
    picked.forEach(q => counts.set(q.area, (counts.get(q.area) ?? 0) + 1));
    expect([...counts.values()]).toEqual([2, 2, 2, 2]);
  });
});

describe('history', () => {
  const a = (id: string, at: string, extra: Partial<Attempt> = {}): Attempt => ({
    id, mode: 'treino', label: 'x', total: 10, correct: 5, durationMs: 1000, at, ...extra,
  });
  it('merges guest attempts without duplicates, newest first', () => {
    const merged = mergeHistory([a('aaaaaa', '2026-01-01T00:00:00.000Z')], [a('aaaaaa', '2026-01-01T00:00:00.000Z'), a('bbbbbb', '2026-02-01T00:00:00.000Z')]);
    expect(merged.map(x => x.id)).toEqual(['bbbbbb', 'aaaaaa']);
  });
  it('aggregates stats', () => {
    const s = computeStats([a('aaaaaa', '2026-01-01T00:00:00.000Z', { mode: 'duelo', outcome: 'win', byArea: { matematica: { correct: 2, total: 3 } } })]);
    expect(s.duels.win).toBe(1);
    expect(s.byArea.matematica).toEqual({ correct: 2, total: 3 });
  });
});
