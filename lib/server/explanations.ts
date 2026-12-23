import { createHash } from 'node:crypto';
import { revalidateTag, unstable_cache } from 'next/cache';
import { tell, WRITTEN, type Explanation } from '../questions/explicadas';
import { LETTERS } from '../questions/types';
import { getJSON, updateJSON } from './store';

/**
 * The owner's say over the explanations. A student in production only gets one the
 * owner has read; the mark is made of the text itself, so a text that changes
 * later, here or in the file, goes back to the pile.
 */
interface Stored {
  /** The owner's version, which wins over the file. */
  texto?: Pick<Explanation, 'passos' | 'erradas'>;
  escondida?: true;
  lida?: string;
}
type Shelf = Record<string, Stored>;

const KEY = 'explicacoes.json';
const TAG = 'explicacoes';
// shortcut: one record for all of them; split it by exam beyond a few hundred.
const shelf = unstable_cache(async () => (await getJSON<Shelf>(KEY)) ?? {}, [TAG], { revalidate: 300, tags: [TAG] });

const print = (e: Pick<Explanation, 'passos' | 'erradas'>) => createHash('sha256').update(JSON.stringify([e.passos, Object.entries(e.erradas).sort()])).digest('base64url').slice(0, 16);
const current = (id: string, s?: Stored): Explanation | null => {
  const file = WRITTEN.get(id);
  return file ? { ...file, ...s?.texto } : null;
};
const isRead = (e: Explanation, s?: Stored) => s?.lida === print(e);
const shows = (e: Explanation, s?: Stored) => !s?.escondida && (isRead(e, s) || process.env.NODE_ENV !== 'production');

/** Finds what to tell each student, or null when only the key can be told. */
export async function teller(): Promise<(id: string, choice: number | null) => string | null> {
  // Without the marks nobody knows what was read, so nothing counts as read.
  const all = await shelf().catch((): Shelf => ({}));
  return (id, choice) => {
    const e = current(id, all[id]);
    return e && shows(e, all[id]) ? tell(e, choice === null ? null : LETTERS[choice]) : null;
  };
}

export const shownCount = async () => {
  const all = await shelf().catch((): Shelf => ({}));
  return [...WRITTEN.keys()].filter(id => shows(current(id, all[id])!, all[id])).length;
};

export interface Reading extends Explanation {
  id: string;
  read: boolean;
  hidden: boolean;
  /** The owner's own version is in use. */
  own: boolean;
}
const view = (id: string, s?: Stored): Reading => {
  const e = current(id, s)!;
  return { ...e, id, read: isRead(e, s), hidden: !!s?.escondida, own: !!s?.texto };
};

/** For the owner, always fresh. */
export async function readings(): Promise<Reading[]> {
  const all = (await getJSON<Shelf>(KEY)) ?? {};
  return [...WRITTEN.keys()].map(id => view(id, all[id]));
}

export type ExplanationAction =
  | { action: 'read'; seen: Pick<Explanation, 'passos' | 'erradas'> }
  | { action: 'unread' | 'hide' | 'show' | 'restore' }
  | { action: 'edit'; passos: string[]; erradas: Record<string, string> };

/** Returns the new state, or a message for the page. */
export async function changeExplanation(id: string, a: ExplanationAction): Promise<Reading | string> {
  const file = WRITTEN.get(id);
  if (!file) return 'Essa questão não tem explicação nossa.';
  if (a.action === 'edit' && Object.keys(a.erradas).sort().join() !== Object.keys(file.erradas).sort().join()) return 'Escreva um motivo para cada alternativa errada.';
  let stale = false;
  const next = await updateJSON<Shelf>(KEY, all => {
    const s: Stored = { ...all?.[id] };
    if (a.action === 'edit') s.texto = { passos: a.passos, erradas: a.erradas };
    else if (a.action === 'restore') delete s.texto;
    else if (a.action === 'hide') s.escondida = true;
    else if (a.action === 'show') delete s.escondida;
    else if (a.action === 'unread') delete s.lida;
    else if (a.action === 'read') {
      // The mark is for the text that was on the screen, not for one saved meanwhile in another tab.
      stale = print(a.seen) !== print(current(id, s)!);
      if (stale) return null;
      s.lida = print(a.seen);
    }
    return { ...all, [id]: s };
  });
  if (stale) return 'O texto mudou em outra aba. Recarregue e leia de novo.';
  revalidateTag(TAG, { expire: 0 });
  return view(id, next![id]);
}
