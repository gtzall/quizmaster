import { POINTS_PER_HIT, type Placed } from './ranking';

export const hitsOf = (points: number) => Math.ceil(points / POINTS_PER_HIT);
export const sayHits = (n: number) => (n === 1 ? 'um acerto' : `${n.toLocaleString('pt-BR')} acertos`);

/** Only people who scored are in the ranking, first to last. */
export const ranked = (list: readonly Placed[]) => list.filter(p => p.points > 0);

/** The distance that matters to whoever is in the middle, in plain words. */
export function gapText(list: readonly Placed[], i: number): string {
  const p = list[i];
  if (!p) return '';
  const me = list.find(x => x.you);
  if (p.you || !me) {
    const who = p.you ? 'Você está' : `${p.nick} está`;
    const above = list.slice(0, i).findLast(x => x.points > p.points);
    if (above) return `${who} em ${p.position}º, a ${sayHits(hitsOf(above.points - p.points))} de ${above.nick}`;
    const tied = list.find(x => x !== p && x.points === p.points);
    return tied ? `${who} em 1º, com ${tied.nick}` : `${who} em 1º`;
  }
  const gap = p.points - me.points;
  if (!gap) return `${p.nick} e você estão empatados`;
  return gap > 0 ? `${p.nick} está ${sayHits(hitsOf(gap))} na sua frente` : `${p.nick} está ${sayHits(hitsOf(-gap))} atrás de você`;
}
