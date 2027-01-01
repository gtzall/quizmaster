import { mesmoPlano, SEM_HORA, type Plano, type PlanoGuardado } from '../plano';
import { api } from './api';

const CHAVE = 'qm.plano.v1';
/** The copy of this browser. Without `conta` it was made by who had not signed in. */
interface Copia extends Partial<PlanoGuardado> {
  conta?: string;
  /** Changed here and the account does not know yet. */
  falta?: boolean;
  /** The plan that did not stay when two met, until the person says it is fine. */
  outro?: Plano | null;
}

function ler(): Copia | null {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as (Copia & Partial<Plano>) | null;
    if (!v || typeof v !== 'object') return null;
    // Before accounts kept it, the plan was the whole record.
    return v.meta && v.semanas && v.desde ? { plano: { meta: v.meta, semanas: v.semanas, desde: v.desde } } : v;
  } catch {
    return null;
  }
}
function escrever(c: Copia | null) {
  try {
    if (c) localStorage.setItem(CHAVE, JSON.stringify(c));
    else localStorage.removeItem(CHAVE);
  } catch {
    // Storage blocked: the address of the page, or the account, keeps it.
  }
}

/** What this browser can show right away. */
export const planoDaqui = () => {
  const c = ler();
  return { plano: c?.plano ?? null, outro: c?.outro ?? null };
};

let indo: { uid: string; volta: Promise<void> } | null = null;
/** Brings the browser and the account to the same plan. Two calls at once are one. Throws without a connection. */
export function acertarPlano(uid: string): Promise<void> {
  if (indo?.uid === uid) return indo.volta;
  const volta = acertar(uid).finally(() => {
    if (indo?.volta === volta) indo = null;
  });
  indo = { uid, volta };
  return volta;
}
async function acertar(uid: string): Promise<void> {
  let c = ler();
  // Of someone else who used this browser.
  if (c?.conta && c.conta !== uid) escrever((c = null));
  const levar = c && (c.falta || !c.conta) && c.plano !== undefined;
  const r = await api<PlanoGuardado & { outro?: Plano | null }>('/api/plano', levar ? { body: { plano: c!.plano, em: c!.em ?? SEM_HORA } } : {});
  const agora = ler();
  // Changed again while the answer was on its way: that one goes next.
  if (JSON.stringify(agora) !== JSON.stringify(c)) return agora && (!agora.conta || agora.conta === uid) ? acertar(uid) : undefined;
  escrever({ plano: r.plano, em: r.em, conta: uid, outro: levar && !c!.conta ? r.outro : c?.outro });
}

/** Whether there is something here the account does not know. Asked on each visit, so it costs no request when there is not. */
export const planoPorLevar = (uid: string) => {
  const c = ler();
  return !!c && c.plano !== undefined && (!c.conta || (c.conta === uid && !!c.falta));
};

/** Begins, changes or, with null, stops. Stays here at once and goes to the account after. */
export async function guardarPlano(plano: Plano | null, uid: string | null): Promise<void> {
  const antes = ler();
  if (!uid) return escrever(plano && { plano, em: new Date().toISOString() });
  if (mesmoPlano(plano, antes?.plano ?? null)) return antes?.outro ? escrever({ ...antes, outro: null }) : undefined;
  // Later than what it replaces, even if the clock of this device is behind.
  const em = new Date(Math.max(Date.now(), Date.parse(antes?.em ?? SEM_HORA) + 1)).toISOString();
  escrever({ plano, em, conta: uid, falta: true });
  // Without a connection it goes on the next visit.
  await acertarPlano(uid).catch(() => undefined);
}

export const esquecerOutro = () => {
  const c = ler();
  if (c) escrever({ ...c, outro: null });
};

/** At sign-out: what belongs to the account does not stay in the browser. */
export const sairDoPlano = () => {
  if (ler()?.conta) escrever(null);
};
