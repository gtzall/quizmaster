import { traco, type Jeito } from '@/lib/redacao/caneta';
import { certeza, COMPETENCIAS } from '@/lib/redacao/criterios';
import { redacaoSchema } from '@/lib/redacao/entrada';
import { cheiaSemMarcas, PLANO_VAZIO, pontos, proximo, zeros } from '@/lib/redacao/regras';
import type { Redacao } from '@/lib/redacao/tipos';

const nova = (r: Partial<Redacao> = {}): Redacao => ({
  id: '3f0c1f0e-6a55-4d0c-9b53-1d2f6d3a7c11', tema: '2025', modo: 'papel', estado: 'revisando', plano: PLANO_VAZIO, texto: '', linhasNoPapel: 28, letra: 80,
  limite: null, ms: 0, criada: 1, mudada: 2, sim: [], notas: [200, null, null, null, null], de: null, prova: null, ...r,
});

describe('the pen', () => {
  it.each<Jeito>(['circulo', 'linha', 'onda', 'chave'])('draws the same %s each time, without a broken number', jeito => {
    const caixa = { x: 40, y: 100, l: 90, a: 21 };
    const d = traco(jeito, caixa, 3);
    expect(d).toMatch(/^M[\d.]/);
    expect(d).not.toMatch(/NaN|undefined|Infinity/);
    expect(traco(jeito, caixa, 3)).toBe(d);
  });
  it('goes around the word and stays off the lines above and below', () => {
    const n = traco('circulo', { x: 40, y: 100, l: 90, a: 21 }, 5).match(/-?\d+(\.\d+)?/g)!.map(Number);
    const xs = n.filter((_, i) => i % 2 === 0);
    const ys = n.filter((_, i) => i % 2 === 1);
    expect(Math.min(...xs)).toBeLessThan(40);
    expect(Math.max(...xs)).toBeGreaterThan(130);
    expect(Math.min(...ys)).toBeGreaterThan(94);
    expect(Math.max(...ys)).toBeLessThan(127);
  });
});

describe('a full grade with nothing ticked', () => {
  it('is asked about once in each competency of each essay', () => {
    expect(cheiaSemMarcas(nova(), 0)).toBe(true);
    expect(cheiaSemMarcas(nova({ notas: [160, null, null, null, null] }), 0)).toBe(false);
    expect(cheiaSemMarcas(nova({ sim: ['c1-formal'] }), 0)).toBe(false);
    expect(cheiaSemMarcas(nova({ sim: [certeza(0)] }), 0)).toBe(false);
    expect(cheiaSemMarcas(nova({ sim: [certeza(0)], notas: [200, 200, null, null, null] }), 1)).toBe(true);
    // What takes points away does not explain a full grade.
    expect(cheiaSemMarcas(nova({ sim: ['c2-tangencia'], notas: [null, 200, null, null, null] }), 1)).toBe(true);
  });
  it('is kept with the essay and changes no points', () => {
    const sim = COMPETENCIAS.map((_, i) => certeza(i));
    const r = nova({ sim, notas: [200, 200, 160, 200, 200] });
    expect(redacaoSchema.safeParse(r).success).toBe(true);
    expect(pontos(r)).toEqual([200, 200, 160, 200, 200]);
    expect(zeros(r)).toEqual([]);
    expect(proximo(r)?.i).toBe(2);
  });
});
