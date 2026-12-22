'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { mergeHistory } from '../game/stats';
import type { Attempt } from '../validation';
import type { OwnView } from '../server/players';
import { api } from './api';
import { setLook } from './look';
import { handOver } from './notebook';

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

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.json() as Promise<{ user: SessionUser | null }>)
      .then(d => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setReady(true));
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
    await handOver().catch(() => undefined);
    // The character chosen in the account comes along.
    await api<{ me: OwnView }>('/api/perfil').then(d => d.me.nick && setLook(d.me.look), () => undefined);
    const local = readLocalHistory();
    if (local.length && (await postAttempts(local).catch(() => false))) {
      writeLocalHistory([]);
      return local.length;
    }
    return 0;
  }, []);

  const signOut = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, ready, record, signedIn, signOut }), [user, ready, record, signedIn, signOut]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAccount(): AccountState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAccount outside AccountProvider');
  return v;
}
