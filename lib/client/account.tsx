'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { mergeHistory } from '../game/stats';
import type { Attempt } from '../validation';
import type { OwnView } from '../server/players';
import { adiantada, api } from './api';
import { setLook } from './look';
import { handOver } from './notebook';
import { acertarPlano, planoPorLevar, sairDoPlano } from './plano';
import { dropRound, readUnsent } from './saved';
import type { Outcome } from './useRound';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
}

interface AccountState {
  user: SessionUser | null;
  ready: boolean;
  /** Saves to the account when logged in, otherwise to this browser. */
  record: (attempt: Omit<Attempt, 'id' | 'at'>) => Promise<void>;
  /** Called after login/signup: uploads guest progress, then clears it. */
  signedIn: (user: SessionUser) => Promise<number>;
  signOut: () => Promise<void>;
}

/** Who was here last. Used only while the server cannot be asked, so nobody looks signed out for lack of internet. */
const LAST_KEY = 'qm.conta.v1';
const remember = (u: SessionUser | null) => {
  try {
    if (u) localStorage.setItem(LAST_KEY, JSON.stringify({ id: u.id, name: u.name, email: '' }));
    else localStorage.removeItem(LAST_KEY);
  } catch {
    // Storage blocked: only the name without internet is lost.
  }
};
const lastOne = (): SessionUser | null => {
  try {
    return JSON.parse(localStorage.getItem(LAST_KEY) ?? 'null') as SessionUser | null;
  } catch {
    return null;
  }
};

const LOCAL_KEY = 'qm.guest-history.v1';
const Ctx = createContext<AccountState | null>(null);

export function readLocalHistory(): Attempt[] {
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '[]') as unknown;
    return Array.isArray(raw) ? (raw as Attempt[]) : [];
  } catch {
    return [];
  }
}

function writeLocalHistory(list: Attempt[]) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
  } catch {
    // Storage full or blocked: progress just is not kept.
  }
}

const newAttemptId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');

async function postAttempts(attempts: Attempt[]): Promise<boolean> {
  const res = await fetch('/api/progress', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ attempts }),
  });
  return res.ok;
}

/** What only this browser knows goes to the account. Runs at sign-in, and on each visit in case the connection had dropped. */
async function bringAlong(uid: string): Promise<number> {
  await handOver().catch(() => undefined);
  if (planoPorLevar(uid)) await acertarPlano(uid).catch(() => undefined);
  for (const { slot, at, ticket, receipts, answers, mode } of readUnsent())
    await api<Outcome>('/api/rodadas/entregar', { body: { ticket, receipts, answers: mode === 'prova' ? answers : undefined } }).then(
      // No score: the round is of someone else who uses this browser.
      o => o.score && dropRound(slot, at),
      () => undefined
    );
  const local = readLocalHistory();
  if (!local.length || !(await postAttempts(local).catch(() => false))) return 0;
  writeLocalHistory([]);
  return local.length;
}

/** Essays are only loaded by who has one in this browser. */
const comRedacoes = async (f: (m: typeof import('./redacoes')) => unknown) => {
  if (Object.keys(localStorage).some(k => k.startsWith('qm.redacao.'))) await f(await import('./redacoes'));
};

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const ask = () =>
      adiantada<{ user: SessionUser | null }>('/api/auth/me')
        .then(d => d ?? fetch('/api/auth/me').then(r => r.json() as Promise<{ user: SessionUser | null }>))
        .then(d => {
          window.removeEventListener('online', ask);
          setUser(d.user);
          remember(d.user);
          if (d.user) void bringAlong(d.user.id);
          else sairDoPlano();
          void comRedacoes(m => (d.user ? m.levarRedacoes(d.user.id) : m.sairDasRedacoes())).catch(() => undefined);
        })
        .catch(() => {
          setUser(lastOne());
          window.addEventListener('online', ask);
        })
        .finally(() => setReady(true));
    void ask();
    return () => window.removeEventListener('online', ask);
  }, []);

  const record = useCallback<AccountState['record']>(
    async partial => {
      const attempt: Attempt = { ...partial, id: newAttemptId(), at: new Date().toISOString() };
      if (user && (await postAttempts([attempt]).catch(() => false))) return;
      writeLocalHistory(mergeHistory(readLocalHistory(), [attempt]));
    },
    [user]
  );

  const signedIn = useCallback<AccountState['signedIn']>(async u => {
    setUser(u);
    remember(u);
    void comRedacoes(m => m.levarRedacoes(u.id)).catch(() => undefined);
    // The character chosen in the account comes along.
    await api<{ me: OwnView }>('/api/perfil').then(d => d.me.nick && setLook(d.me.look), () => undefined);
    return bringAlong(u.id);
  }, []);

  const signOut = useCallback(async () => {
    // What is still on its way goes first, while the session lasts.
    await comRedacoes(m => user && m.levarRedacoes(user.id)).catch(() => undefined);
    if (user && planoPorLevar(user.id)) await acertarPlano(user.id).catch(() => undefined);
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    remember(null);
    sairDoPlano();
    await comRedacoes(m => m.sairDasRedacoes()).catch(() => undefined);
  }, [user]);

  const value = useMemo(() => ({ user, ready, record, signedIn, signOut }), [user, ready, record, signedIn, signOut]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAccount(): AccountState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAccount outside AccountProvider');
  return v;
}
