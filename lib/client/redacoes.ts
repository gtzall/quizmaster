'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { horaDeMandar, OLHAR_MS, SO_TEMPO_MS } from '../redacao/envio';
import { LETRA } from '../redacao/linhas';
import { PLANO_VAZIO, vazia } from '../redacao/regras';
import type { Redacao } from '../redacao/tipos';
import type { Guardada, Salvo } from '../server/redacoes';
import { useAccount } from './account';
import { api, messageOf } from './api';

/**
 * Essays in this browser. Every key pressed is written here first, so closing the tab, losing the connection or a
 * failed save never takes text away. With an account a copy goes to it from time to time, and always
 * when the person leaves. See lib/redacao/envio.ts.
 */
interface Copia {
  redacao: Redacao;
  /** The account it belongs to, or null for someone without one. */
  dono: string | null;
  /** Revision of the account this was made from. 0 when the account never had it. */
  base: number;
  /** Has changes the account does not. */
  suja: boolean;
  /** Changes that left for the account, in case the answer never came. */
  enviadas?: number[];
}
const PREFIXO = 'qm.redacao.';
const LETRA_KEY = 'qm.letra.v1';

const ler = (id: string): Copia | null => {
  try {
    return JSON.parse(localStorage.getItem(PREFIXO + id) ?? 'null') as Copia | null;
  } catch {
    return null;
  }
};
/** False when the browser does not keep it: storage blocked or full. */
const gravar = (id: string, c: Copia | null) => {
  try {
    if (c) localStorage.setItem(PREFIXO + id, JSON.stringify(c));
    else localStorage.removeItem(PREFIXO + id);
    return true;
  } catch {
    return false;
  }
};
function copias(): Copia[] {
  try {
    return Object.keys(localStorage)
      .filter(k => k.startsWith(PREFIXO))
      .flatMap(k => ler(k.slice(PREFIXO.length)) ?? []);
  } catch {
    return [];
  }
}

export const aLetra = () => {
  try {
    return Number(localStorage.getItem(LETRA_KEY)) || LETRA;
  } catch {
    return LETRA;
  }
};
export const lembrarLetra = (n: number) => {
  try {
    localStorage.setItem(LETRA_KEY, String(n));
  } catch {
    // It lasts for this essay.
  }
};

/** Starts one. It is only in this browser until something is written. */
export function criar(dados: Pick<Redacao, 'tema'> & Partial<Redacao>, dono: string | null): string {
  const agora = Date.now();
  const redacao: Redacao = {
    id: crypto.randomUUID(),
    modo: 'tela',
    estado: 'escrevendo',
    plano: PLANO_VAZIO,
    texto: '',
    linhasNoPapel: null,
    letra: aLetra(),
    limite: null,
    ms: 0,
    criada: agora,
    mudada: agora,
    sim: [],
    notas: [null, null, null, null, null],
    de: null,
    prova: null,
    ...dados,
  };
  // What was opened and left blank does not pile up.
  for (const c of copias()) if (vazia(c.redacao) && !c.redacao.prova && agora - c.redacao.mudada > 86_400_000) gravar(c.redacao.id, null);
  const c: Copia = { redacao, dono, base: 0, suja: true };
  if (!gravar(redacao.id, c)) semLugar.set(redacao.id, c);
  return redacao.id;
}
/** Only for browsers that keep nothing: the essay lives while the page does. */
const semLugar = new Map<string, Copia>();
const pegar = (id: string) => ler(id) ?? semLugar.get(id) ?? null;

type Envio = 'nada' | 'foi' | { conflito: Guardada } | { apagada: true };
/** One at a time per essay, even with two tabs open on it. */
const umaVez = <T>(id: string, f: () => Promise<T>): Promise<T> => (navigator.locks ? navigator.locks.request(PREFIXO + id, f) : f()) as Promise<T>;

/** `saindo`: the page may be gone before the answer, so the browser is asked to finish sending without it. */
async function levar(id: string, uid: string, saindo = false): Promise<Envio> {
  for (;;) {
    const c = pegar(id);
    if (!c?.suja || c.dono !== uid || vazia(c.redacao)) return 'nada';
    const { mudada } = c.redacao;
    // Written down before it leaves, so a lost answer is not taken for someone else's change.
    por(id, { ...c, enviadas: [...new Set([...(c.enviadas ?? []), mudada])].slice(-50) });
    const r = await api<Salvo>('/api/redacoes', { body: { redacao: c.redacao, base: c.base }, keepalive: saindo });
    const agora = pegar(id);
    if (!agora) return 'nada';
    if ('conflito' in r) {
      // Another one from here arrived while this was on its way.
      if (agora.base !== c.base) continue;
      // The copy there is the one this browser sent before, and only the answer was lost.
      if (!agora.enviadas?.includes(r.conflito.redacao.mudada)) return r;
      por(id, { ...agora, base: r.conflito.rev });
      continue;
    }
    if (!('rev' in r)) return { apagada: true };
    // A later one already arrived.
    if (r.rev < agora.base) return 'foi';
    // More may have been typed while this was on its way.
    por(id, { ...agora, base: r.rev, suja: agora.redacao.mudada !== mudada, enviadas: agora.enviadas?.filter(m => m > mudada) ?? [] });
    return 'foi';
  }
}
const enviar = (id: string, uid: string) => umaVez(id, () => levar(id, uid));
function por(id: string, c: Copia) {
  if (gravar(id, c)) semLugar.delete(id);
  else semLugar.set(id, c);
}

/** What was written before signing in becomes of the account, and what did not reach it goes now. */
export async function levarRedacoes(uid: string) {
  for (const c of copias()) {
    const { id } = c.redacao;
    if (c.dono === null) gravar(id, { ...c, dono: uid, base: 0, suja: true });
    if ((c.dono ?? uid) !== uid || (!c.suja && c.dono)) continue;
    await enviar(id, uid).catch(() => undefined);
  }
}
/** Whoever leaves takes the copies along. One that the account does not have yet waits for its owner, and is shown to nobody else. */
export function sairDasRedacoes() {
  for (const c of copias()) if (c.dono && (!c.suja || vazia(c.redacao))) gravar(c.redacao.id, null);
}
/** The one to go on with, for the study page. */
export const redacaoAberta = (uid: string | null) =>
  copias()
    .filter(c => c.dono === uid && c.redacao.estado !== 'feita' && !vazia(c.redacao))
    .sort((a, b) => b.redacao.mudada - a.redacao.mudada)[0]?.redacao ?? null;

/** Takes one away, here and in the account. */
export async function apagarRedacao(id: string, uid: string | null) {
  if (uid && (pegar(id)?.base ?? 1)) await api(`/api/redacoes/${id}`, { method: 'DELETE' });
  gravar(id, null);
  semLugar.delete(id);
}

/** Every essay of the person here, the last one touched first. Null while it opens. */
export function useRedacoes() {
  const { user, ready } = useAccount();
  const uid = user?.id ?? null;
  const [lista, setLista] = useState<Redacao[] | null>(null);
  const [falhou, setFalhou] = useState<string | null>(null);

  const abrir = useCallback(async () => {
    const daqui = () => copias().filter(c => c.dono === uid && !vazia(c.redacao));
    const mostrar = (l: Redacao[]) => setLista(l.sort((a, b) => b.mudada - a.mudada));
    if (!uid) {
      sairDasRedacoes();
      setFalhou(null);
      return mostrar(daqui().map(c => c.redacao));
    }
    try {
      await levarRedacoes(uid);
      const { redacoes } = await api<{ redacoes: Guardada[] }>('/api/redacoes');
      const sujas = daqui().filter(c => c.suja);
      // Erased in another device.
      for (const c of daqui()) if (!c.suja && !redacoes.some(g => g.redacao.id === c.redacao.id)) gravar(c.redacao.id, null);
      setFalhou(null);
      mostrar([...sujas.map(c => c.redacao), ...redacoes.map(g => g.redacao).filter(r => !sujas.some(c => c.redacao.id === r.id))]);
    } catch (e) {
      setFalhou(messageOf(e));
      mostrar(daqui().map(c => c.redacao));
    }
  }, [uid]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- storage is only readable after mount
    if (ready) void abrir();
  }, [abrir, ready]);

  const apagar = useCallback(
    async (id: string) => {
      await apagarRedacao(id, uid);
      setLista(l => l?.filter(r => r.id !== id) ?? null);
    },
    [uid]
  );
  return { lista, falhou, abrir, apagar, uid };
}

export type Guardado = 'conta' | 'aqui' | 'indo' | 'fila' | 'solta';
/** What should not wait: the essay was handed in, or the browser does not keep it. */
const ESPERA = 2500;

/** One essay, open. Two tabs show the same text, because each key goes through the storage they share. */
export function useRedacao(id: string | null) {
  const { user, ready } = useAccount();
  const uid = user?.id ?? null;
  const [copia, setCopia] = useState<Copia | null | undefined>(undefined);
  const [erro, setErro] = useState<string | null>(null);
  const [solta, setSolta] = useState(false);
  const [conflito, setConflito] = useState<Guardada | 'apagada' | null>(null);
  const [indo, setIndo] = useState(false);
  const relogio = useRef(0);
  const ida = useRef({ emDia: 0, falhou: false });
  const atual = useRef<string | null>(null);

  const mostrar = useCallback(() => {
    if (id) setCopia(pegar(id));
  }, [id]);

  const subir = useCallback(
    async (saindo = false) => {
      if (!id || !uid) return;
      const c = pegar(id);
      setIndo(!!c?.suja && !vazia(c.redacao));
      try {
        // The queue takes a moment that a closing page does not have. Two at once do no harm: see `levar`.
        const r = await (saindo ? levar(id, uid, true) : enviar(id, uid));
        setErro(null);
        ida.current = { emDia: Date.now(), falhou: false };
        if (typeof r === 'object') setConflito('conflito' in r ? r.conflito : 'apagada');
      } catch (e) {
        setErro(messageOf(e));
        ida.current.falhou = true;
      } finally {
        setIndo(false);
        if (atual.current === id) mostrar();
      }
    },
    [id, mostrar, uid]
  );

  useEffect(() => {
    if (!id || !ready) return;
    atual.current = id;
    ida.current = { emDia: Date.now(), falhou: false };
    let fora = false;
    void (async () => {
      const c = pegar(id);
      // The one of another person who uses this browser is as if it were not here.
      const minha = c && (c.dono === uid || c.dono === null) ? c : null;
      if (minha && minha.dono === null && uid) por(id, { ...minha, dono: uid, base: 0, suja: true });
      if (minha) mostrar();
      if (!uid) return minha ? undefined : setCopia(null);
      if (minha?.suja || minha?.dono === null) return void subir();
      const g = await api<{ guardada: Guardada | null }>(`/api/redacoes/${id}`).then(
        r => r.guardada,
        () => undefined
      );
      if (fora) return;
      const agora = pegar(id);
      if (g && !agora?.suja && g.rev !== agora?.base) por(id, { redacao: g.redacao, dono: uid, base: g.rev, suja: false });
      // Erased in another device, and nothing new was written here.
      if (g === null && agora && !agora.suja) gravar(id, null);
      if (g || (minha && pegar(id))) mostrar();
      else setCopia(null);
    })();
    const outra = (e: StorageEvent) => e.key === PREFIXO + id && mostrar();
    // Leaving the tab is the last chance to send, and the network coming back the first.
    const sair = () => document.hidden && void subir(true);
    const voltar = () => void subir();
    const olhar = () => {
      const c = pegar(id);
      if (c?.suja && horaDeMandar({ ...ida.current, mexida: c.redacao.mudada, naConta: c.base > 0 }, Date.now())) void subir();
    };
    window.addEventListener('storage', outra);
    window.addEventListener('online', voltar);
    document.addEventListener('visibilitychange', sair);
    const insiste = window.setInterval(olhar, OLHAR_MS);
    return () => {
      fora = true;
      atual.current = null;
      window.clearTimeout(relogio.current);
      window.clearInterval(insiste);
      window.removeEventListener('storage', outra);
      window.removeEventListener('online', voltar);
      document.removeEventListener('visibilitychange', sair);
      void subir();
    };
  }, [id, mostrar, ready, subir, uid]);

  const mudar = useCallback(
    (f: Partial<Redacao> | ((r: Redacao) => Partial<Redacao>)) => {
      const c = id ? pegar(id) : null;
      if (!c) return;
      const novo = typeof f === 'function' ? f(c.redacao) : f;
      const agora = Date.now();
      // The clock alone stays here and goes along with the next word, unless a good while went by.
      const soTempo = Object.keys(novo).join() === 'ms' && agora - c.redacao.mudada < SO_TEMPO_MS;
      const nova = { ...c, redacao: { ...c.redacao, ...novo, ...(soTempo ? {} : { mudada: Math.max(agora, c.redacao.mudada + 1) }) }, suja: c.suja || !soTempo };
      por(id!, nova);
      setSolta(semLugar.has(id!));
      setCopia(nova);
      if (!uid || (nova.redacao.estado === c.redacao.estado && !semLugar.has(id!))) return;
      window.clearTimeout(relogio.current);
      relogio.current = window.setTimeout(() => void subir(), ESPERA);
    },
    [id, subir, uid]
  );

  /** The two copies met: keep this one, the other one, or both. */
  const resolver = useCallback(
    (como: 'esta' | 'outra' | 'duas') => {
      const c = id ? pegar(id) : null;
      if (!c || !conflito) return;
      const la = conflito === 'apagada' ? null : conflito;
      if (como === 'duas') {
        const copia = { ...c.redacao, id: crypto.randomUUID(), mudada: Date.now() };
        por(copia.id, { ...c, redacao: copia, base: 0, suja: true, enviadas: [] });
        if (uid) void enviar(copia.id, uid).catch(() => undefined);
      }
      if (como === 'esta') por(id!, { ...c, base: la?.rev ?? 0, suja: true });
      else if (la) por(id!, { redacao: la.redacao, dono: c.dono, base: la.rev, suja: false });
      else gravar(id!, null);
      setConflito(null);
      mostrar();
      void subir();
    },
    [conflito, id, mostrar, subir, uid]
  );

  const guardado: Guardado = solta ? 'solta' : !uid ? 'aqui' : erro ? 'fila' : !copia?.suja ? 'conta' : indo ? 'indo' : 'aqui';
  return { redacao: copia === undefined ? undefined : (copia?.redacao ?? null), guardado, erro, conflito, mudar, resolver, subir, uid };
}
