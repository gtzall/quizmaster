import { renderToStaticMarkup } from 'react-dom/server';
import { Mesa } from '@/components/account/Mesa';
import { Abertura } from '@/components/provas/Abertura';
import { tamanho } from '@/components/quiz/Onda';
import { onibus, rua } from '@/components/site/cena';
import { fichaDe } from '@/lib/acervo/folha';
import { daBanca } from '@/lib/acervo/provas';
import { CAIXA, trilha } from '@/lib/acervo/voo';

test('the trail has one place per question, the same distance apart, inside its box', () => {
  for (const n of [1, 12, 48, 90]) {
    const t = trilha(n);
    expect(t).toHaveLength(n);
    for (const [x, y] of t) expect(x >= 0 && x <= CAIXA.w && y >= 0 && y <= CAIXA.h).toBe(true);
  }
  const t = trilha(48);
  const passos = t.slice(1).map(([x, y], i) => Math.hypot(x - t[i][0], y - t[i][1]));
  expect(Math.max(...passos) - Math.min(...passos)).toBeLessThan(10);
});

test('a board opens with every question of its newest exam and the way into it', () => {
  const ita = daBanca('ita').map(fichaDe);
  const html = renderToStaticMarkup(<Abertura nome='ITA' quem='bruxa' provas={ita} voa>x</Abertura>);
  expect(html.match(/h\.01/g)).toHaveLength(ita[0].questoes);
  expect(html).toContain(`/provas/ita/${ita[0].id.slice(4)}`);
  const uerj = daBanca('uerj').map(fichaDe);
  const chao = renderToStaticMarkup(<Abertura nome='UERJ' quem='descolado' provas={uerj} voa={false}>x</Abertura>);
  expect(chao.match(/<i /g)).toHaveLength(uerj[0].questoes);
});

test('the desk piles one book per area, and an empty one says how to begin', () => {
  const com = renderToStaticMarkup(<Mesa look='nerd' dias={1} areas={[['matematica', { correct: 3, total: 10 }], ['geral', { correct: 4, total: 5 }]]}>x</Mesa>);
  expect(com).toContain('href="/treino/nivel?area=matematica"');
  expect(com).toContain('Treinar Matemática: 3 certas de 10');
  expect(com).toContain('dia seguido');
  expect(com).toContain('href="/treino"');
  expect(renderToStaticMarkup(<Mesa look='nerd' dias={null} areas={[]}>x</Mesa>)).toContain('Faça dez questões');
});

test('a dot of the wave is there only while the wave passes', () => {
  expect(tamanho(300, 300)).toBe(0);
  expect(tamanho(300, 250)).toBe(0);
  expect(tamanho(300, 360)).toBeGreaterThan(5);
  expect(tamanho(300, 600)).toBe(0);
});

test('the last scene uses two inks and paper, and nothing broken', () => {
  for (const svg of [rua(), onibus()]) expect(svg.replace(/base64,[^"]*/g, '')).not.toMatch(/NaN|undefined|Infinity/);
  // Coral is the only colour that is not from the blue ink.
  const cores = new Set([...(rua() + onibus()).matchAll(/"(#[0-9a-f]{6})[0-9a-f]{0,2}"/g)].map(m => m[1]));
  for (const c of cores) {
    const [r, , b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    expect(c === '#ff6a4d' || b >= r).toBe(true);
  }
  // Everyone on the bus travels inside the file: an image cannot load another one.
  expect(onibus().match(/data:image\/webp;base64,/g)).toHaveLength(9);
});
