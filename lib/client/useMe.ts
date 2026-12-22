'use client';

import { useCallback, useEffect, useState } from 'react';
import { dayOf, streak, type Days } from '../game/ranking';
import { dueNow, type Slips } from '../game/review';
import type { OwnView } from '../server/players';
import { readLocalHistory, useAccount } from './account';
import { api } from './api';
import { setLook } from './look';
import { readSlips } from './notebook';

export interface Me {
  /** Null for a visitor. */
  view: OwnView | null;
  classes: { code: string; name: string; owner: boolean }[];
  slips: Slips;
  /** Ids to review today, the longest waiting first. */
  due: string[];
  streak: number;
}

/** Everything the site knows about the person here, from the account or from this browser. */
export function useMe() {
  const { user, ready } = useAccount();
  const [me, setMe] = useState<Me | null>(null);
  const [failed, setFailed] = useState(false);
  const [asked, setAsked] = useState(0);

  useEffect(() => {
    if (!ready) return;
    let gone = false;
    const today = dayOf(Date.now());
    const load = async (): Promise<Me> => {
      if (!user) {
        const slips = readSlips();
        const days: Days = Object.fromEntries(readLocalHistory().map(a => [dayOf(Date.parse(a.at)), 0]));
        return { view: null, classes: [], slips, due: dueNow(slips, today), streak: streak(days, today) };
      }
      const [p, n] = await Promise.all([api<{ me: OwnView; classes: Me['classes'] }>('/api/perfil'), api<{ slips: Slips }>('/api/revisao')]);
      // The account has the last word on who you are.
      if (p.me.nick) setLook(p.me.look);
      return { view: p.me, classes: p.classes, slips: n.slips, due: dueNow(n.slips, today), streak: p.me.streak };
    };
    load().then(
      m => {
        if (gone) return;
        setMe(m);
        setFailed(false);
      },
      () => !gone && setFailed(true)
    );
    return () => {
      gone = true;
    };
  }, [asked, ready, user]);

  return { me, failed, reload: useCallback(() => setAsked(n => n + 1), []) };
}
