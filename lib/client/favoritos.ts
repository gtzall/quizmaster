'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { somar, type Favorito } from '../favoritos';
import { useAccount } from './account';
import { api } from './api';

const CHAVE = 'qm.favoritos.v1';
const daqui = (): Favorito[] => {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) ?? '[]') as unknown;
    return Array.isArray(v) ? (v as Favorito[]) : [];
  } catch {
    return [];
  }
};
const escrever = (l: Favorito[]) => (l.length ? localStorage.setItem(CHAVE, JSON.stringify(l)) : localStorage.removeItem(CHAVE));

/** One list for the whole page: every ribbon and the favourites screen read from here. Null while it opens. */
let lista: Favorito[] | null = null;
let falhou = false;
let dono: string | null | undefined;
const ouvintes = new Set<() => void>();
const por = (l: Favorito[] | null, erro = false) => {
  lista = l;
  falhou = erro;
  ouvintes.forEach(f => f());
};
const ouvir = (f: () => void) => {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
};
if (typeof window !== 'undefined') window.addEventListener('storage', e => dono === null && (e.key === CHAVE || e.key === null) && por(daqui()));

/** What the favourites page asked for before the scripts arrived. */
export interface Cedo {
  uid: string | null;
  favoritos: Favorito[] | null;
}
let cedo: Cedo | null = null;
/** Shows that answer right away. Who is signed in is confirmed after, by the account. */
export function adiantar(c: Cedo) {
  if (dono !== undefined) return;
  cedo = c;
  por(somar(c.favoritos ?? [], daqui()));
}

async function abrir(uid: string | null) {
  if (dono === uid) return;
  const novo = dono === undefined && cedo?.uid === uid ? cedo.favoritos : null;
  cedo = null;
  dono = uid;
  if (!uid) return por(daqui());
  const antes = daqui();
  if (novo && !antes.length) return por(novo);
  if (!novo) por(null);
  try {
    // What was marked before signing in goes to the account, and only then leaves the browser.
    const r = await api<{ favoritos: Favorito[] }>('/api/favoritos', antes.length ? { body: { por: antes } } : {});
    if (antes.length) escrever([]);
    if (dono === uid) por(r.favoritos);
  } catch {
    if (dono !== uid) return;
    dono = undefined;
    por(null, true);
  }
}

export function useFavoritos() {
  const { user, ready } = useAccount();
  const uid = user?.id ?? null;
  const atual = useSyncExternalStore(ouvir, () => lista, () => null);
  const erro = useSyncExternalStore(ouvir, () => falhou, () => false);
  useEffect(() => {
    if (ready) void abrir(uid);
  }, [ready, uid]);

  /** Marks or unmarks at once and tells the account after. Goes back, and throws, when it could not be kept. */
  const alternar = useCallback(
    async (k: string) => {
      const antes = lista ?? [];
      const tem = antes.some(f => f.k === k);
      const novo = { k, em: new Date().toISOString() };
      por(tem ? antes.filter(f => f.k !== k) : somar(antes, [novo]));
      try {
        if (uid) await api('/api/favoritos', { body: tem ? { tirar: [k] } : { por: [novo] } });
        else escrever(lista!);
      } catch (e) {
        por(tem ? somar(lista ?? [], antes.filter(f => f.k === k)) : (lista ?? []).filter(f => f.k !== k));
        throw e;
      }
    },
    [uid]
  );
  return { lista: atual, pronto: ready, falhou: erro, abrir: useCallback(() => abrir(uid), [uid]), alternar };
}
