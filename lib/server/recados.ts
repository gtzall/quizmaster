import { z } from 'zod';
import { ASSUNTOS, DIAS_CONTATO, DIAS_RECADO, DIAS_RECADO_RESOLVIDO, MAX_RECADO, type Assunto } from '../contato';
import { dayOf, shiftDay } from '../game/ranking';
import { limpar, type Acao } from './avisos';
import { newId } from './crypto';
import { del, getJSON, putJSON, updateJSON } from './store';

/**
 * Messages from the contact page. Like a report, they do not say who wrote. An e-mail only exists when the person
 * asks for an answer, and it stays in a record of its own, so it can go away before the message does.
 */
export interface Recado {
  id: string;
  assunto: Assunto;
  texto: string;
  em: string;
  versao: string;
  /** Part of the site the person came from, such as "/provas". */
  pagina?: string;
  /** An e-mail was left. Gone once the message is solved. */
  contato?: true;
  resolvido?: string;
}
interface Caixa {
  lista: Recado[];
  hoje: { dia: string; n: number };
}
interface Contato {
  email: string;
  em: string;
}

const KEY = 'recados.json';
const doContato = (id: string) => `recados-contato/${id}.json`;
export const MAX_RECADOS = 200;
export const MAX_RECADOS_POR_DIA = 100;

export const recadoSchema = z.strictObject({
  assunto: z.enum(Object.keys(ASSUNTOS) as [Assunto, ...Assunto[]]),
  texto: z.string().trim().min(5).max(MAX_RECADO).transform(limpar),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(160)
    .refine(v => !v || z.email().safeParse(v).success, 'confira o endereço, falta alguma parte')
    .default(''),
  versao: z.string().regex(/^[\w.+-]{1,40}$/),
  pagina: z.string().regex(/^\/[a-z-]{0,30}$/).optional(),
});
export type NovoRecado = z.infer<typeof recadoSchema>;

const vale = (r: Recado, hoje: string) => r.em >= shiftDay(hoje, -DIAS_RECADO) && (!r.resolvido || r.resolvido >= shiftDay(hoje, -DIAS_RECADO_RESOLVIDO));

/** False when the box is full for today, or for good with messages nobody solved. */
export async function guardarRecado(n: NovoRecado, agora = Date.now()): Promise<boolean> {
  const dia = dayOf(agora);
  const id = newId(12);
  let coube = true;
  const { email, ...resto } = n;
  // First, so a message never says there is an e-mail that was not kept.
  if (email) await putJSON(doContato(id), { email, em: dia } satisfies Contato, { ttlDays: DIAS_CONTATO });
  try {
    await updateJSON<Caixa>(
      KEY,
      c => {
        const hoje = c?.hoje.dia === dia ? c.hoje : { dia, n: 0 };
        let lista = (c?.lista ?? []).filter(r => vale(r, dia));
        if (lista.length >= MAX_RECADOS) {
          const sai = lista.filter(r => r.resolvido).sort((a, b) => a.resolvido!.localeCompare(b.resolvido!))[0];
          lista = lista.filter(r => r !== sai);
        }
        coube = hoje.n < MAX_RECADOS_POR_DIA && lista.length < MAX_RECADOS;
        if (!coube) return null;
        return { lista: [{ id, ...resto, em: dia, ...(email ? { contato: true as const } : {}) }, ...lista], hoje: { dia, n: hoje.n + 1 } };
      },
      { ttlDays: DIAS_RECADO }
    );
  } catch (e) {
    coube = false;
    throw e;
  } finally {
    if (!coube && email) await del(doContato(id));
  }
  return coube;
}

export type RecadoLido = Recado & { email?: string };
/** For the owner: open ones first, the newest on top, with the e-mail of who asked for an answer unless it is only to count. */
export async function lerRecados(agora = Date.now(), emails = true): Promise<RecadoLido[]> {
  const hoje = dayOf(agora);
  const lista = ((await getJSON<Caixa>(KEY))?.lista ?? []).filter(r => vale(r, hoje));
  const comEmail = await Promise.all(
    lista.map(async ({ contato, ...r }): Promise<RecadoLido> => {
      const c = emails && contato && r.em >= shiftDay(hoje, -DIAS_CONTATO) ? await getJSON<Contato>(doContato(r.id)) : null;
      return c ? { ...r, contato, email: c.email } : r;
    })
  );
  // The sort keeps the order of arrival inside each half.
  return comEmail.sort((a, b) => Number(!!a.resolvido) - Number(!!b.resolvido));
}

/**
 * Takes away what is past its time. The Blob store drops an e-mail by itself on its last day; on a server with its
 * own disk this is what does it.
 */
export async function varrerRecados(agora = Date.now()): Promise<void> {
  const hoje = dayOf(agora);
  const passou = (r: Recado) => !!r.contato && r.em < shiftDay(hoje, -DIAS_CONTATO);
  const antes = (await getJSON<Caixa>(KEY))?.lista ?? [];
  if (!antes.some(r => passou(r) || !vale(r, hoje))) return;
  // The e-mails first: if this stops halfway, the message still says there is one to take.
  for (const r of antes) if (passou(r)) await del(doContato(r.id));
  await updateJSON<Caixa>(KEY, c => c && { ...c, lista: c.lista.filter(r => vale(r, hoje)).map(r => (passou(r) ? { ...r, contato: undefined } : r)) }, { ttlDays: DIAS_RECADO });
}

/** The owner's hand on one message. Solving it takes the e-mail away for good: undoing does not bring it back. */
export async function mudarRecado(id: string, acao: Acao, agora = Date.now()): Promise<boolean> {
  let tinha = false;
  const feito = await updateJSON<Caixa>(
    KEY,
    c => {
      const r = c?.lista.find(x => x.id === id);
      if (!c || !r) return null;
      tinha = !!r.contato;
      if (acao === 'apagar') return { ...c, lista: c.lista.filter(x => x !== r) };
      const novo: Recado = acao === 'resolver' ? { ...r, resolvido: dayOf(agora), contato: undefined } : { ...r, resolvido: undefined };
      return { ...c, lista: c.lista.map(x => (x === r ? novo : x)) };
    },
    { ttlDays: DIAS_RECADO }
  );
  if (feito && tinha && acao !== 'reabrir') await del(doContato(id));
  return !!feito;
}
