'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { faltaram, juntar, type Correcao, type Feita } from '../acervo/folha';
import type { PlacarDoDesafio } from '../server/folhas';
import { useAccount } from './account';
import { api } from './api';
import { getLook } from './look';

export interface Resposta extends Correcao {
  gabarito: string;
  conferidoEm: string;
  desafio?: { code: string; passe: string; placar: PlacarDoDesafio };
}

/** An answer sheet in this browser. The clock is made of times of day, so it goes on while the page is closed. */
export interface Folha {
  id: string;
  prova: string;
  /** Said on the study page, which does not load the collection. */
  titulo: string;
  versao: string;
  lingua?: string;
  aberta: number;
  /** Milliseconds already spent on pause, and since when it is paused now. */
  pausado: number;
  pausaDesde: number | null;
  marcas: string;
  /** Questions to come back to. */
  voltar: number[];
  /** Only these numbers: going over the ones missed. */
  so?: number[];
  /** Time spent, set when it is handed in. */
  ms: number | null;
  desafio?: string;
  /** The essay done with it, null when the student left it out. Missing in sheets from before 24 December 2026. */
  redacao?: string | null;
  /** When it was put aside, so the clock does not run meanwhile. */
  largada?: number;
  resposta?: Resposta;
}

const PREFIXO = 'qm.folha.';
/** The sheet that was on the exam before this one. */
const ANTERIOR = 'qm.folha-anterior.';
const FEITAS = 'qm.folhas.v1';

function ler<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
}
function gravar(key: string, v: unknown) {
  try {
    if (v === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(v));
  } catch {
    // Storage blocked or full: the sheet goes on in this tab, it just will not survive a refresh.
  }
}

export const gasto = (f: Folha, agora = Date.now()) => f.ms ?? Math.max(0, (f.pausaDesde ?? agora) - f.aberta - f.pausado);
export const marcadas = (f: Pick<Folha, 'marcas'>) => [...f.marcas].filter(m => m !== '.').length;

/** Sheets started and not handed in, by exam. */
export function abertas(): Record<string, Folha> {
  const out: Record<string, Folha> = {};
  try {
    for (const k of Object.keys(localStorage))
      if (k.startsWith(PREFIXO)) {
        const f = ler<Folha>(k);
        if (f && !f.resposta) out[f.prova] = f;
      }
  } catch {
    // Storage blocked: nothing was kept.
  }
  return out;
}
export const feitasAqui = () => ler<Feita[]>(FEITAS) ?? [];

/** The history of sheets: from this browser, and from the account when there is one. */
export function useFeitas() {
  const { user, ready } = useAccount();
  const [feitas, setFeitas] = useState<Feita[] | null>(null);
  useEffect(() => {
    if (!ready) return;
    let fora = false;
    const daqui = feitasAqui();
    const mostrar = (f: Feita[]) => !fora && setFeitas(f);
    if (!user) mostrar(daqui);
    else
      // What was done before signing in goes to the account once.
      (daqui.length ? api<{ feitas: Feita[] }>('/api/provas/minhas', { body: { feitas: daqui } }) : api<{ feitas: Feita[] }>('/api/provas/minhas')).then(
        r => {
          gravar(FEITAS, null);
          mostrar(r.feitas);
        },
        () => mostrar(daqui)
      );
    return () => {
      fora = true;
    };
  }, [ready, user]);
  return feitas;
}

/** The sheet of one exam. Every change is written on top of what is stored, so two tabs never erase each other's marks. */
export function useFolha(prova: string) {
  const { record } = useAccount();
  const [folha, setFolha] = useState<Folha | null | undefined>(undefined);
  const [anterior, setAnterior] = useState<Folha | null>(null);
  const agora = useRef<Folha | null>(null);
  const key = PREFIXO + prova;
  const antes = ANTERIOR + prova;

  const por = useCallback((f: Folha | null) => {
    agora.current = f;
    setFolha(f);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- storage is only readable after mount
    por(ler<Folha>(key));
    setAnterior(ler<Folha>(antes));
    const on = (e: StorageEvent) => {
      if (e.storageArea !== localStorage) return;
      if (e.key === key || e.key === null) por(ler<Folha>(key));
      if (e.key === antes || e.key === null) setAnterior(ler<Folha>(antes));
    };
    window.addEventListener('storage', on);
    return () => window.removeEventListener('storage', on);
  }, [antes, key, por]);

  /** Nothing with a mark on it is thrown away: it waits until the next one takes its place. */
  const guardarAnterior = useCallback(() => {
    const f = ler<Folha>(key) ?? agora.current;
    if (!f || !marcadas(f)) return;
    // Going over the mistakes does not take the place of the whole result.
    if (f.so && f.resposta && ler<Folha>(antes)?.resposta) return;
    const g = { ...f, largada: Date.now() };
    gravar(antes, g);
    setAnterior(g);
  }, [antes, key]);

  const mudar = useCallback(
    (f: (f: Folha) => Folha) => {
      const guardada = ler<Folha>(key);
      const base = guardada?.id === agora.current?.id ? guardada : agora.current;
      if (!base || base.resposta) return;
      const nova = f(base);
      gravar(key, nova);
      por(nova);
    },
    [key, por]
  );

  const abrir = useCallback(
    (nova: Pick<Folha, 'titulo' | 'versao' | 'lingua' | 'so' | 'desafio' | 'redacao'> & { questoes: number }) => {
      const { questoes, ...resto } = nova;
      const f: Folha = { id: crypto.randomUUID(), prova, ...resto, aberta: Date.now(), pausado: 0, pausaDesde: null, marcas: '.'.repeat(questoes), voltar: [], ms: null };
      guardarAnterior();
      gravar(key, f);
      por(f);
    },
    [guardarAnterior, key, por, prova]
  );

  const largar = useCallback(() => {
    guardarAnterior();
    gravar(key, null);
    por(null);
  }, [guardarAnterior, key, por]);

  /** The one before comes back, and what is here now waits in its place. */
  const desfazer = useCallback(() => {
    const volta = ler<Folha>(antes);
    if (!volta) return;
    const { largada, ...f } = volta;
    gravar(antes, null);
    setAnterior(null);
    guardarAnterior();
    const nova = f.pausaDesde === null && largada ? { ...f, pausado: f.pausado + Date.now() - largada } : f;
    gravar(key, nova);
    por(nova);
  }, [antes, guardarAnterior, key, por]);

  const enviando = useRef(false);
  /** Hands in. Safe to repeat: the server counts one sheet once. The correction shows after `antes`. */
  const entregar = useCallback(
    async (label: string, antes?: Promise<void>) => {
      if (enviando.current) return;
      enviando.current = true;
      try {
        mudar(f => ({ ...f, ms: gasto(f), pausaDesde: null }));
        const f = agora.current;
        if (!f || f.resposta) return;
        const r = await api<Resposta>('/api/provas/corrigir', { body: corpo(f) });
        await antes;
        const jaVeio = ler<Folha>(key);
        // The other tab may have handed it in first.
        if (jaVeio?.id === f.id && jaVeio.resposta) return por(jaVeio);
        const pronta = { ...f, resposta: r };
        gravar(key, pronta);
        por(pronta);
        if (f.so || !r.total) return;
        gravar(FEITAS, juntar(feitasAqui(), [{ id: f.id, prova, versao: f.versao, certas: r.certas, total: r.total, ms: f.ms!, em: new Date().toISOString(), ...faltaram(r.itens) }]));
        void record({ mode: 'prova', label, total: r.total, correct: r.certas, durationMs: Math.min(f.ms!, 28_800_000) });
      } finally {
        enviando.current = false;
      }
    },
    [key, mudar, por, prova, record]
  );

  /** Keeps something the result learned later, such as the link of a challenge. */
  const anotar = useCallback(
    (r: Partial<Resposta>) => {
      const f = agora.current;
      if (!f?.resposta) return;
      const nova = { ...f, resposta: { ...f.resposta, ...r } };
      gravar(key, nova);
      por(nova);
    },
    [key, por]
  );

  return { folha, anterior, abrir, mudar, largar, desfazer, entregar, anotar };
}

export const corpo = (f: Folha) => ({ id: f.id, prova: f.prova, versao: f.versao, lingua: f.lingua, marcas: f.marcas, so: f.so, ms: Math.round(f.ms ?? 0), look: getLook(), desafio: f.desafio });
