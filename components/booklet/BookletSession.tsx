'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ErrorState, QuestionSkeleton } from '@/components/quiz/States';
import { reducedMotion, setCor, sortearCor } from '@/lib/client/cor';
import { CoverFace, type CoverInfo } from './Cover';
import { Opening } from './Opening';
import s from './booklet.module.css';

interface Props {
  info: CoverInfo;
  /** The choices, printed on the colour beside the cover. */
  setup: ReactNode;
  action: string;
  onStart: () => void;
  /** 0 before the first start, then one more for each new set of questions. */
  run: number;
  ready: boolean;
  error?: string | null;
  onRetry: () => void;
  onBack: () => void;
  /** Gets true while the cover is still closed, so clocks can wait. */
  children: (closed: boolean) => ReactNode;
}

/** Setup with the booklet on the table, then the cover opening, then the questions. */
export function BookletSession({ info, setup, action, onStart, run, ready, error, onRetry, onBack, children }: Props) {
  const coverRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [from, setFrom] = useState<DOMRect | null>(null);
  const [openedRun, setOpenedRun] = useState(0);
  const closed = run > 0 && openedRun !== run && !error;

  const done = useCallback(() => {
    setOpenedRun(run);
    pageRef.current?.focus({ preventScroll: true });
  }, [run]);

  // Without motion there is no shuffle: the colour changes and the page is there.
  useEffect(() => {
    if (!closed || !ready || !reducedMotion()) return;
    setCor(sortearCor());
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reacts to loaded questions, media query is client only
    done();
  }, [closed, done, ready]);

  if (run === 0) {
    return (
      <div className={s.table}>
        <div className={s.setup}>{setup}</div>
        <div className={s.side}>
          <div className={s.still} ref={coverRef}>
            <span className={s.under} data-cor='azul' />
            <span className={s.under} data-cor='verde' />
            <span className={s.under} data-cor='cinza' />
            <span className={s.under} data-cor='amarelo' />
            <CoverFace info={info} />
          </div>
          <button
            className={`btn ${s.start}`}
            onClick={() => {
              setFrom(coverRef.current?.getBoundingClientRect() ?? null);
              onStart();
            }}
          >
            {action}
          </button>
        </div>
      </div>
    );
  }
  if (error) return <ErrorState message={error} onRetry={onRetry} onBack={onBack} />;
  return (
    <div ref={pageRef} tabIndex={-1} className={s.page} data-running>
      {closed && !reducedMotion() && <Opening key={`capa-${run}`} info={info} from={from} ready={ready} onDone={done} />}
      {ready ? children(closed) : <QuestionSkeleton />}
    </div>
  );
}
