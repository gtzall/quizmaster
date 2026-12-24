import { corrigir, fichaDe, juntar, type Feita } from '@/lib/acervo/folha';
import { cumpridas, errosPorMateria, maisDias, METAS, montar, semanaDe } from '@/lib/acervo/plano';
import { PROVAS, provaDe } from '@/lib/acervo/provas';
import type { Prova } from '@/lib/acervo/tipos';

const base: Prova = {
  id: 'uerj-2099-x',
  banca: 'uerj',
  ano: 2099,
  nome: 'x',
  de: 11,
  letras: 4,
  blocos: [{ nome: 'A', de: 11, ate: 12 }, { nome: 'B', de: 13, ate: 15 }],
  minutos: null,
  anulada: 'fora',
  pagina: '',
  conferidoEm: '',
  versoes: [{ nome: 'V', prova: '', gabarito: '', chave: 'AB*..', linguas: { Inglês: 'CD', Espanhol: 'DC' } }],
};
const e = { versao: 'V', lingua: 'Inglês', marcas: 'AC.CC' };

test('corrects by number, language and subject', () => {
  const c = corrigir(base, e)!;
  expect([c.certas, c.total, c.branco, c.anuladas]).toEqual([2, 4, 0, 1]);
  expect(c.blocos).toEqual([{ nome: 'A', certas: 1, total: 2 }, { nome: 'B', certas: 1, total: 2 }]);
  expect(corrigir(base, { ...e, lingua: 'Espanhol' })!.certas).toBe(2);
});

test('an annulled question follows the board', () => {
  expect(corrigir({ ...base, anulada: 'certa' }, e)).toMatchObject({ certas: 3, total: 5 });
});

test('only the asked numbers count when going over mistakes', () => {
  expect(corrigir(base, { ...e, so: [12, 14] })).toMatchObject({ certas: 1, total: 2 });
});

test('a sheet that does not belong to the exam is refused', () => {
  for (const x of [{ versao: 'W' }, { lingua: undefined }, { lingua: 'Latim' }, { marcas: 'AB' }, { marcas: 'EEEEE' }]) expect(corrigir(base, { ...e, ...x })).toBeNull();
});

test('every exam corrects its own key to full marks', () => {
  for (const p of PROVAS)
    for (const v of p.versoes)
      for (const lingua of v.linguas ? Object.keys(v.linguas) : [undefined]) {
        let i = 0;
        const marcas = [...v.chave].map(l => (l === '.' ? v.linguas![lingua!][i++] : l)).map(l => (l === '*' ? '.' : l)).join('');
        const c = corrigir(p, { versao: v.nome, lingua, marcas });
        expect([p.id, v.nome, c?.certas]).toEqual([p.id, v.nome, c?.total]);
      }
});

test('the history keeps one line per sheet, newest first', () => {
  const f = (id: string, em: string) => ({ id, em }) as Feita;
  expect(juntar([f('a', '2'), f('b', '1')], [f('a', '2'), f('c', '3')]).map(x => x.id)).toEqual(['c', 'a', 'b']);
});

test('a plan ends on the newest exams, in order, without repeating', () => {
  const fichas = PROVAS.map(fichaDe);
  for (const m of METAS)
    for (const n of [5, 13, 26]) {
      const plano = montar(m, n, fichas);
      const provas = plano.flatMap(s => s.tarefas).flatMap(t => (t.prova ? [t.prova] : []));
      expect(plano).toHaveLength(n);
      expect(provas.length).toBe(Math.min(n - 1, fichas.filter(m.serve).length));
      expect(new Set(provas).size).toBe(provas.length);
      const anos = provas.map(p => provaDe(p)!.ano);
      expect(anos).toEqual([...anos].sort((a, b) => a - b));
    }
});

test('the plan follows the mistakes, by subject', () => {
  const fichas = PROVAS.map(fichaDe);
  const ita = METAS.find(m => m.id === 'ita')!;
  const de2018 = (erros?: Parameters<typeof montar>[3]) => montar(ita, 13, fichas, erros).flatMap(s => s.tarefas).flatMap(t => (t.prova?.startsWith('ita-2018') ? [provaDe(t.prova)!.nome] : []));
  // Without results, what the goal promises: exact sciences first.
  expect(de2018()).toEqual(['Matemática', 'Física', 'Química', 'Português']);
  const folha = (prova: string, erradas: number[]): Feita => ({ id: prova, prova, versao: '', certas: 0, total: 20, ms: 1, em: '2026-01-01T00:00:00.000Z', erradas });
  const erros = errosPorMateria([folha('ita-2017-ingles', [1, 2]), folha('ita-2017-quimica', [1, 2, 3, 4, 5, 6, 7, 8]), folha('ita-2017-matematica', [])], fichas, { matematica: { correct: 1, total: 2 } });
  expect(erros).toEqual([{ nome: 'Química', erros: 8, total: 20, brancos: 0 }, { nome: 'Inglês', erros: 2, total: 20, brancos: 0 }, { nome: 'Matemática', erros: 1, total: 22, brancos: 0 }]);
  expect(de2018(erros)).toEqual(['Química', 'Inglês', 'Matemática', 'Física']);
  // Química is trained in Natureza, which takes every other week.
  const treinos = montar(ita, 13, fichas, erros).slice(0, 4).map(s => s.tarefas[0].texto.split(' de ')[1]);
  expect(treinos).toEqual(['Natureza', 'Matemática', 'Natureza', 'Matemática']);
});

test('a blank is not a mistake', () => {
  const fichas = PROVAS.map(fichaDe);
  const f: Feita = { id: 'x', prova: 'ita-2017-quimica', versao: '', certas: 12, total: 20, ms: 1, em: '2026-01-01T00:00:00.000Z', erradas: [1, 2, 3, 4, 5, 6, 7, 8], vazias: [3, 4, 5, 6, 7, 8] };
  expect(errosPorMateria([f], fichas, { matematica: { correct: 1, total: 10, blank: 8 } })).toEqual([{ nome: 'Química', erros: 2, total: 14, brancos: 6 }]);
});

test('a week of the plan knows its days and what was done in them', () => {
  expect(maisDias('2026-12-28', 7)).toBe('2027-01-04');
  expect(['2026-12-23', '2026-12-24', '2026-12-30', '2026-12-31'].map(d => semanaDe('2026-12-24', d))).toEqual([-1, 0, 0, 1]);
  const plano = montar(METAS[0], 5, PROVAS.map(fichaDe));
  const [treino, prova] = plano[0].tarefas;
  const meio = (d: string) => new Date(`${d}T12:00:00`).toISOString();
  const r = (d: string, total: number, blank?: number) => ({ label: 'Treino', at: meio(d), byArea: { [treino.area!]: { total, blank } } });
  const feito = (rodadas: Parameters<typeof cumpridas>[3], desde: string | null = '2026-12-24') => cumpridas(plano, desde, new Set([prova.prova!]), rodadas)[0];
  expect(feito([r('2026-12-24', 5), r('2026-12-30', 5)])).toEqual([true, true, false]);
  // Skipped questions, another week and a plan that did not start do not count.
  expect(feito([r('2026-12-24', 10, 4), r('2026-12-31', 10)])).toEqual([false, true, false]);
  expect(feito([r('2026-12-24', 10)], null)).toEqual([false, true, false]);
  expect(feito([{ label: 'Revisão das erradas', at: meio('2026-12-25') }])).toEqual([false, true, true]);
});
