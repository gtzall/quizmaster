import { hitsOf, ranked } from '@/lib/game/gap';
import type { Placed } from '@/lib/game/ranking';
import type { Seat } from './Columns';

/** Tied people have no order between them, so the same character does not stand beside itself when someone else can. */
export function mixed(seats: Seat[]): Seat[] {
  const out = [...seats];
  for (let i = 1; i < out.length; i++) {
    if (out[i].look !== out[i - 1].look) continue;
    const j = out.findIndex(
      (p, k) => k > i && p.position === out[i].position && p.look !== out[i].look
    );
    if (j > 0) [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The board as columns: last place first, because the ranking climbs to the right. */
export const seatsOf = (list: readonly Placed[]): Seat[] =>
  mixed(
    ranked(list)
      .map(p => ({
        key: p.robot ? `robo ${p.nick}` : p.nick,
        name: p.you ? 'Você' : p.nick,
        look: p.look,
        worn: p.worn,
        position: p.position,
        hits: hitsOf(p.points),
        you: p.you,
        robot: p.robot,
      }))
      .reverse()
  );
