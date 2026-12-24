import inep from '@/lib/questions/enem-inep.json';
import { comInep, nivelDe } from '@/lib/questions/niveis';
import { proximoNivel } from '@/lib/questions/nivel';
import { PROVAS } from '@/lib/acervo/provas';
import type { Question } from '@/lib/questions/types';

const q = (id: string, correct = 0) => ({ id, correct, alternatives: ['A', 'B', 'C', 'D', 'E'].map(letter => ({ letter, text: letter, image: null })) }) as Question;

describe("INEP's difficulty", () => {
  it('ties every area of every year to one blue booklet, far from any other', () => {
    const prova = Object.entries(inep.prova as unknown as Record<string, [number, string, number, number, number]>);
    expect(prova).toHaveLength(15 * 4);
    for (const [area, [, cor, iguais, total, rival]] of prova) {
      expect([area, cor]).toEqual([area, 'AZUL']);
      expect(total).toBeGreaterThanOrEqual(39);
      // The few that differ are listed as corrections, never guessed.
      expect(total - iguais).toBeLessThanOrEqual(3);
      expect(iguais - rival).toBeGreaterThanOrEqual(8);
    }
  });

  it('corrects a letter only to what the official key of the blue booklet says', () => {
    for (const [id, letra] of Object.entries(inep.correcoes)) {
      const [, ano, n] = id.split('-').map(Number);
      const p = PROVAS.find(p => p.id === `enem-${ano}-dia${n <= 90 ? 1 : 2}`)!;
      expect([id, p.versoes.find(v => v.nome === 'Azul')!.chave[n - p.de]]).toEqual([id, letra]);
    }
  });

  it('follows the fixed cut-offs', () => {
    expect([-1, 0.49, 0.5, 1.24, 1.25, 1.99, 2, 4].map(nivelDe)).toEqual(['facil', 'facil', 'media', 'media', 'dificil', 'dificil', 'muito-dificil', 'muito-dificil']);
  });

  it('puts the level and the official letter on a question', () => {
    // 3 x 18 x 4 = 216, so the cube has 6 cm of edge: letter B.
    expect(comInep(q('enem-2010-139')).correct).toBe(1);
    expect(comInep(q('enem-2022-100', 2)).correct).toBe(2);
    expect(comInep(q('enem-2022-100')).level).toBeDefined();
    // Language questions, questions INEP left out, and other sources have none.
    expect(comInep(q('enem-2020-5')).level).toBeUndefined();
    expect(comInep(q('local-1')).level).toBeUndefined();
  });

  it('climbs with seven of ten and comes down with three', () => {
    expect(proximoNivel('facil', 7, 10)).toBe('media');
    expect(proximoNivel('media', 6, 10)).toBe('media');
    expect(proximoNivel('dificil', 3, 10)).toBe('media');
    expect(proximoNivel('muito-dificil', 10, 10)).toBe('muito-dificil');
    expect(proximoNivel('facil', 0, 10)).toBe('facil');
  });
});
