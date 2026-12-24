import duel from '@/lib/questions/duel-enem.json';
import { EXPLAINED, explainedPart, tell, WRITTEN } from '@/lib/questions/explicadas';
import { PROVAS } from '@/lib/acervo/provas';
import raw from '@/lib/questions/explicadas.json';

/** `certa` was worked out from the question; `correctAlternative` came from the INEP. */
describe('explained questions', () => {
  it('agree with the official key and explain a different, existing option', () => {
    expect(new Set(EXPLAINED.map(q => q.id)).size).toBe(raw.length);
    for (const [i, q] of raw.entries()) {
      const { certa, engana, passos } = q.explicacao;
      const erradas = WRITTEN.get(EXPLAINED[i].id)!.erradas;
      expect([q.index, certa]).toEqual([q.index, q.correctAlternative]);
      expect(engana).not.toBe(certa);
      expect(q.alternatives.map(a => a.letter)).toContain(engana);
      expect(Object.keys(erradas)).toEqual(q.alternatives.map(a => a.letter).filter(l => l !== certa));
      for (const [l, why] of Object.entries(erradas)) expect(why).toMatch(new RegExp(`^A letra ${l}[ ,].{20,}\\.$`));
      expect(new Set(Object.values(erradas)).size).toBe(4);
      expect(passos.length).toBeGreaterThan(1);
      expect(EXPLAINED[i].alternatives[EXPLAINED[i].correct].letter).toBe(certa);
      for (const l of ['A', 'B', 'C', 'D', 'E', null]) expect(tell(WRITTEN.get(EXPLAINED[i].id)!, l).split('\n').at(-1)).toBe(erradas[l && l !== certa ? l : engana]);
      const same = duel.find(d => d.year === q.year && d.index === q.index);
      if (same) expect(same.correctAlternative).toBe(certa);
    }
  });
  it('agree with the key read from the PDF of the INEP', () => {
    for (const q of raw) {
      const p = PROVAS.find(p => p.id === `enem-${q.year}-dia${q.index <= 90 ? 1 : 2}`)!;
      expect([q.year, q.index, p.versoes.find(v => v.nome === 'Azul')!.chave[q.index - p.de]]).toEqual([q.year, q.index, q.explicacao.certa]);
    }
  });
  it('cover every real question of the duel, the ones that come up most', () => {
    expect(duel.filter(d => !WRITTEN.has(`enem-${d.year}-${d.index}`))).toEqual([]);
  });
  it('spread each first round over the four areas', () => {
    for (const n of [0, 1, 2, 3]) {
      expect(explainedPart(n)).toHaveLength(10);
      expect(new Set(explainedPart(n).map(q => q.area)).size).toBe(4);
    }
    expect(explainedPart(4)).toEqual([]);
  });
});
