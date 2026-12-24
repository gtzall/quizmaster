import { favoritosSchema, MAX_FAVORITOS, melhorGrade, partir, questaoSchema, somar } from '@/lib/favoritos';

const f = (k: string, em: string) => ({ k, em: `2026-12-${em}T10:00:00.000Z` });

it('joins the browser and the account, newest first, without repeating', () => {
  expect(somar([f('quiz:a', '03'), f('prova:x', '05')], [f('prova:x', '01'), f('prova:y', '04')]).map(x => `${x.k} ${x.em.slice(8, 10)}`)).toEqual(['prova:y 04', 'quiz:a 03', 'prova:x 01']);
  expect(somar(Array.from({ length: 400 }, (_, i) => f(`prova:p${i}`, '01')), [])).toHaveLength(MAX_FAVORITOS);
});

it('takes only keys of things that exist here', () => {
  const ok = (k: string) => favoritosSchema.safeParse({ tirar: [k] }).success;
  for (const k of ['prova:ita-2015-fisica', 'questao:enem-2019-12-ingles', 'questao:local-3', 'quiz:abcdefghij_-1234']) expect([k, ok(k)]).toEqual([k, true]);
  for (const k of ['prova:../x', 'questao:enem-1', 'quiz:curto', 'outro:abc', '']) expect([k, ok(k)]).toEqual([k, false]);
  expect(partir('questao:enem-2019-12')).toEqual(['questao', 'enem-2019-12']);
});

it('picks the grid that leaves the last row full, or the least empty', () => {
  expect([4, 5, 6, 7, 8, 10, 11, 12].map(n => melhorGrade(n, [5, 6, 4]))).toEqual([4, 5, 6, 4, 4, 5, 6, 6]);
});

it('opens only questions of the bank by address', () => {
  expect(['enem-2019-12', 'enem-2019-3-ingles', 'local-4', 'enem-2019-12/..', '../x', ''].map(id => questaoSchema.safeParse(id).success)).toEqual([true, true, true, false, false, false]);
});
