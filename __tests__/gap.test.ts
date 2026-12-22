import { gapText, ranked } from '@/lib/game/gap';
import { place, type Runner } from '@/lib/game/ranking';

const who = (nick: string, p: number, you?: true): Runner => ({ nick, look: 'nerd', worn: null, you, points: { semana: p, mes: p, ano: p } });

test('people without points are not ranked', () => {
  expect(ranked(place([who('Ana', 0), who('Bia', 20)], 'semana')).map(p => p.nick)).toEqual(['Bia']);
});

test('the distance is told in right answers, from whoever is in the middle', () => {
  const list = place([who('Bia', 80), who('Eu', 50, true), who('Rafa', 40), who('Lia', 40)], 'semana');
  expect(gapText(list, 1)).toBe('Você está em 2º, a 3 acertos de Bia');
  expect(gapText(list, 0)).toBe('Bia está 3 acertos na sua frente');
  expect(gapText(list, 2)).toBe('Lia está um acerto atrás de você');
  expect(gapText(place([who('Bia', 80), who('Eu', 80, true)], 'semana'), 1)).toBe('Você está em 1º, com Bia');
});
