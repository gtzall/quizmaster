'use client';

import { useEffect, type RefObject } from 'react';
import { calm } from '@/lib/client/motion';

/** Scrolls the options clear of the sheet that just came up: all of them if they fit, at least the marked ones if not. */
export function useAnswersInSight(stage: RefObject<HTMLElement | null>, shown: boolean, index: number) {
  useEffect(() => {
    if (!shown) return;
    const sheet = stage.current?.querySelector<HTMLElement>('[data-sheet]');
    const marks = [...(stage.current?.querySelectorAll<HTMLElement>('[data-is="right"], [data-is="wrong"]') ?? [])];
    if (!sheet || !marks.length) return;
    const list = marks[0].closest('ol')!.getBoundingClientRect();
    const floor = innerHeight - sheet.offsetHeight - 12;
    const bottom = list.height < floor - 12 ? list.bottom : Math.max(...marks.map(m => m.getBoundingClientRect().bottom));
    if (bottom > floor) window.scrollBy({ top: bottom - floor, behavior: calm() ? 'instant' : 'smooth' });
  }, [index, shown, stage]);
}
