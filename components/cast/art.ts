import { kit, type Drawing } from './kit';
import { ROBOS } from './robos';
import { TURMA } from './turma';
import type { CharacterId } from './types';

export const DRAWINGS: Record<CharacterId, Drawing> = { ...TURMA, ...ROBOS };

/** The drawing alone, for a badge or an image file. `uid` keeps its ids apart from the others on the page. */
export function artOf(id: CharacterId, uid: string, face: 'rest' | 'asleep' = 'rest'): string {
  const { body, head } = DRAWINGS[id](kit(uid, false, face));
  return body + head;
}
