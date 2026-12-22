import { hitsOf, ranked } from '@/lib/game/gap';
import type { Placed } from '@/lib/game/ranking';
import type { Seat } from './Columns';

/** The board as columns: last place first, because the ranking climbs to the right. */
export const seatsOf = (list: readonly Placed[]): Seat[] =>
  ranked(list)
    .map(p => ({ key: p.robot ? `robo ${p.nick}` : p.nick, name: p.you ? 'Você' : p.nick, look: p.look, worn: p.worn, position: p.position, hits: hitsOf(p.points), you: p.you, robot: p.robot }))
    .reverse();
