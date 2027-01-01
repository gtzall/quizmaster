import { dayOf, shiftDay } from '../game/ranking';
import { AS_MEDIDAS, type Dia, type Medida } from '../uso';
import { depois } from './depois';
import { getJSON, updateJSON } from './store';

/**
 * Totals of each day and nothing else. They add up in memory and are written together, at most once every ten
 * minutes by each server, because the free store has few writes. What a server had in memory when it was switched
 * off is lost, so the numbers can be a little low.
 */
type Somas = Partial<Record<Medida, number>>;
interface Guardado {
  /** The first day counted. Before it there is no number, which is not the same as zero. */
  desde: string;
  dias: Record<string, Somas>;
}
const KEY = 'uso.json';
export const DIAS_DE_USO = 180;
export const ESPERA_MS = 10 * 60_000;
/** Far above what a school could do in a day; whatever passes it is not study. */
export const MAX_NO_DIA = 50_000;

interface Memoria {
  dias: Record<string, Somas>;
  /** When the oldest count not written yet came in. */
  desde: number | null;
  escrita: number;
  relogio?: ReturnType<typeof setTimeout>;
}
/** Each route can get its own copy of this module; the counts of all of them meet here. */
const casa = globalThis as typeof globalThis & { __qmUso?: Memoria };
const memoria = () => (casa.__qmUso ??= { dias: {}, desde: null, escrita: 0 });

const somar = (a: Somas = {}, b: Somas = {}): Somas => Object.fromEntries(AS_MEDIDAS.flatMap(m => (a[m] || b[m] ? [[m, Math.min(MAX_NO_DIA, (a[m] ?? 0) + (b[m] ?? 0))]] : [])));

/** Writes what is in memory. If the store fails, it goes back to memory and waits for the next time. */
export async function gravarUso(agora = Date.now()): Promise<void> {
  const m = memoria();
  const { dias, desde } = m;
  clearTimeout(m.relogio);
  m.relogio = undefined;
  if (desde === null) return;
  m.dias = {};
  m.desde = null;
  m.escrita = agora;
  const hoje = dayOf(agora);
  try {
    await updateJSON<Guardado>(KEY, g => {
      const todos = { ...g?.dias };
      for (const [d, s] of Object.entries(dias)) todos[d] = somar(todos[d], s);
      const ficam = Object.entries(todos).filter(([d]) => d >= shiftDay(hoje, -DIAS_DE_USO));
      return { desde: g?.desde ?? Object.keys(dias).sort()[0], dias: Object.fromEntries(ficam.sort(([a], [b]) => a.localeCompare(b))) };
    });
  } catch (e) {
    for (const [d, s] of Object.entries(dias)) m.dias[d] = somar(m.dias[d], s);
    m.desde = Math.min(desde, m.desde ?? desde);
    throw e;
  }
}

/** The end of something writes as soon as it may; the start of something waits for its end. */
const FIM: readonly Medida[] = ['terminadas', 'entregues', 'contas'];

/** Adds one to the totals of today. Never holds the answer, and never breaks it. */
export function contar(quais: readonly Medida[], agora = Date.now()): void {
  const m = memoria();
  const hoje = dayOf(agora);
  for (const q of quais) m.dias[hoje] = somar(m.dias[hoje], { [q]: 1 });
  m.desde ??= agora;
  if (agora - m.desde >= ESPERA_MS || (quais.some(q => FIM.includes(q)) && agora - m.escrita >= ESPERA_MS)) return depois(() => gravarUso(agora));
  // For a server that stays on. One that sleeps between requests is covered by the line above.
  if (!m.relogio) {
    m.relogio = setTimeout(() => void gravarUso().catch((e: unknown) => console.error(e)), ESPERA_MS);
    m.relogio.unref?.();
  }
}

/** The last days, the oldest first, with what was never measured told apart from zero. */
export async function lerUso(quantos = 30, agora = Date.now()): Promise<Dia[]> {
  const g = await getJSON<Guardado>(KEY);
  const hoje = dayOf(agora);
  return Array.from({ length: quantos }, (_, i): Dia => {
    const dia = shiftDay(hoje, i - quantos + 1);
    if (!g || dia < g.desde) return { dia, medido: false };
    return { dia, medido: true, ...(Object.fromEntries(AS_MEDIDAS.map(m => [m, g.dias[dia]?.[m] ?? 0])) as Record<Medida, number>) };
  });
}
