'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { flushSync } from 'react-dom';
import { Badge, BADGES, Character, medalhaSvg, type BadgeId, type BadgeInfo } from '@/components/cast';
import { api, messageOf } from '@/lib/client/api';
import { girar } from '@/lib/client/girar';
import { useLook } from '@/lib/client/look';
import { calm } from '@/lib/client/motion';
import { sharePicture } from '@/lib/client/share';
import type { OwnView } from '@/lib/server/players';
import s from './badges.module.css';

/** Pixels of the finger from one medal to the next. */
const STEP = 150;
/** Where to go to earn each one. */
const WAY: Record<BadgeId, [href: string, label: string]> = {
  'dez-seguidas': ['/treino', 'Fazer um treino'],
  'primeira-prova': ['/prova', 'Escolher uma prova'],
  'semana-inteira': ['/treino', 'Responder a de hoje'],
  'turma-junta': ['/desafios', 'Desafiar um amigo'],
  'quatro-areas': ['/treino', 'Treinar todas as áreas'],
  'venceu-nanquim': ['/duelo', 'Enfrentar o Titã'],
  'leu-a-explicacao': ['/revisao', 'Ir para a revisão'],
  virada: ['/treino', 'Voltar numa área'],
  'no-tempo': ['/prova', 'Escolher uma prova'],
  'antes-da-aula': ['/treino', 'Fazer um treino'],
};
const day = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' });
const when = (iso: string) => {
  const d = day.format(new Date(iso));
  return `Ganha ${/^(sábado|domingo)/.test(d) ? 'no' : 'na'} ${d.replace('-feira', '')}`;
};

/** The collection: a carousel that follows the finger, or every medal loose on the table. One can be worn. `nova`: the first one was just won. */
export function BadgeRoom({ me, list, start, nova = false, onWorn }: { me: OwnView | null; list: BadgeInfo[]; start: BadgeId; nova?: boolean; onWorn?: (id: BadgeId | null) => void }) {
  const own = useLook();
  const got = me?.badges ?? {};
  const [at, setAt] = useState(() => Math.max(0, list.findIndex(b => b.id === start)));
  /** The medals are drawn from the middle outwards, one at a time, so neither opening nor dragging waits for a drawing. */
  const [first] = useState(at);
  const [drawn, setDrawn] = useState(2);
  useEffect(() => {
    if (drawn >= list.length) return;
    const id = window.setTimeout(() => setDrawn(drawn + 1), drawn === 2 ? 520 : 70);
    return () => window.clearTimeout(id);
  }, [drawn, list.length]);
  const [loose, setLoose] = useState(false);
  const [worn, setWorn] = useState<BadgeId | null>(me?.worn ?? null);
  const [happy, setHappy] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const room = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; from: number; moved: boolean; last: number; t: number; v: number } | null>(null);
  const b = list[at];
  const mine = b.id in got;

  const to = (i: number) => {
    setAt(Math.max(0, Math.min(list.length - 1, i)));
    setSaid(null);
    setProblem(null);
  };
  const flick = () => {
    const el = ring.current?.querySelector<HTMLElement>('[data-on="true"] > span');
    if (el && mine) girar(el, b.material);
  };
  /** How far between two medals the finger is, and where the mouse looks at the one in the middle. */
  const lean = ({ f = 0, x = 0, y = 0 }) => {
    // Written on the elements that move and nowhere else: inherited, it would restyle every line of ten drawings.
    for (const e of ring.current?.children ?? []) {
      const one = e as HTMLElement;
      one.style.setProperty('--anel-f', f.toFixed(3));
      const medal = one.firstElementChild as HTMLElement | null;
      if (!medal) continue;
      const on = one.dataset.on === 'true';
      medal.style.transform = on && (x || y) ? `rotateY(${(x * 24).toFixed(1)}deg) rotateX(${(y * -15).toFixed(1)}deg)` : '';
      const light = medal.querySelector<SVGElement>('[data-p="luz"]');
      if (light) light.style.transform = on && (f || x) ? `translateX(${(f * -240 + x * 90).toFixed(1)}px)` : '';
    }
  };
  const onKey = (e: KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ' ') && !loose) {
      e.preventDefault();
      flick();
      return;
    }
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    to(at + d);
  };
  const down = (e: PointerEvent) => {
    if (!loose) drag.current = { x: e.clientX, from: at, moved: false, last: e.clientX, t: e.timeStamp, v: 0 };
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) {
      if (e.pointerType !== 'mouse' || loose || calm()) return;
      const r = e.currentTarget.getBoundingClientRect();
      return lean({ x: ((e.clientX - r.left) / r.width - 0.5) * 2, y: ((e.clientY - r.top) / r.height - 0.5) * 2 });
    }
    const by = e.clientX - d.x;
    if (!d.moved && Math.abs(by) < 6) return;
    if (!d.moved) {
      e.currentTarget.setPointerCapture(e.pointerId);
      ring.current!.dataset.held = '';
    }
    d.moved = true;
    const i = Math.max(0, Math.min(list.length - 1, d.from - Math.round(by / STEP)));
    // The medals change places in the same frame as the finger moves.
    if (i !== at) flushSync(() => to(i));
    d.v = d.v * 0.6 + ((e.clientX - d.last) / Math.max(1, e.timeStamp - d.t)) * 0.4;
    [d.last, d.t] = [e.clientX, e.timeStamp];
    // Past the first or the last it gives a little and holds.
    const f = by / STEP + i - d.from;
    lean({ f: Math.abs(f) > 0.5 ? Math.sign(f) * (0.8 - 0.15 / Math.abs(f)) : f });
  };
  const up = () => {
    const d = drag.current;
    // A short quick push is enough to pass one.
    if (d?.moved && at === d.from && Math.abs(d.v) > 0.35) to(at - Math.sign(d.v));
    delete ring.current!.dataset.held;
    lean({});
    window.setTimeout(() => (drag.current = null));
  };

  /** The medal flies onto the character, and the character likes it. */
  async function wear(id: BadgeId | null) {
    setProblem(null);
    const before = worn;
    const from = room.current?.querySelector(`[data-badge="${id}"]`)?.getBoundingClientRect();
    const target = room.current?.querySelector('[data-me]')?.getBoundingClientRect();
    if (id && from && target && !calm()) {
      const el = document.createElement('div');
      el.className = s.flying;
      el.innerHTML = `<svg viewBox="-12 -12 224 224">${medalhaSvg(id, 'voando')}</svg>`;
      const w = target.width * 0.27;
      Object.assign(el.style, { left: `${target.right - target.width * 0.09 - w}px`, top: `${target.bottom - target.height * 0.03 - w}px`, width: `${w}px` });
      room.current!.closest('dialog')!.append(el);
      const box = el.getBoundingClientRect();
      const dx = from.left - box.left;
      const dy = from.top - box.top;
      await el.animate(
        [
          { transform: `translate(${dx}px, ${dy}px) scale(${from.width / w})`, easing: 'cubic-bezier(.3,0,.2,1)' },
          { transform: `translate(${dx * 0.42}px, ${dy * 0.42 - 70}px) scale(${(from.width / w) * 0.55}) rotate(-14deg)`, offset: 0.55, easing: 'cubic-bezier(.5,0,.9,.6)' },
          { transform: 'none' },
        ],
        { duration: 560 }
      ).finished.catch(() => undefined);
      el.remove();
    }
    setWorn(id);
    setHappy(!!id);
    window.setTimeout(() => setHappy(false), 1600);
    try {
      await api('/api/perfil', { method: 'PUT', body: { worn: id } });
      onWorn?.(id);
    } catch (e) {
      setWorn(before);
      setProblem(messageOf(e));
    }
  }

  async function show() {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="-12 -12 224 224">${medalhaSvg(b.id, 'foto')}</svg>`;
    const done = await sharePicture(svg, b.name, b.rule).catch(() => null);
    setSaid(done === 'saved' ? 'Imagem salva' : done === 'shared' ? 'Mandada' : null);
    if (!done) setProblem('Não deu para montar a imagem neste navegador.');
  }

  return (
    <div className={s.room} ref={room}>
      <header className={s.who}>
        <span data-me>
          <Character id={me?.nick ? me.look : own} worn={worn} state={happy ? 'right' : 'idle'} size={84} />
        </span>
        <div>
          <h2>Conquistas</h2>
          <p>
            {Object.keys(got).length} de {BADGES.length}
          </p>
        </div>
      </header>

      <div
        ref={ring}
        className={s.ring}
        data-loose={loose}
        role='group'
        aria-roledescription='carrossel'
        aria-label='Suas conquistas. Setas para os lados trocam, Enter gira a que está no meio.'
        tabIndex={0}
        onKeyDown={onKey}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={() => !drag.current && lean({})}
      >
        {list.map((x, i) => {
          const d = i - at;
          return (
            <span
              key={x.id}
              data-badge={x.id}
              data-on={i === at}
              aria-hidden='true'
              style={{ visibility: Math.abs(d) > 2 && !loose ? 'hidden' : undefined, '--d': Math.max(-3, Math.min(3, d)), '--col': i % 4, '--line': Math.floor(i / 4), '--tilt': `${((i * 37) % 17) - 8}deg`, zIndex: 9 - Math.abs(d) } as CSSProperties}
              onClick={() => {
                if (drag.current?.moved) return;
                if (i === at && !loose) return flick();
                to(i);
                setLoose(false);
              }}
            >
              {(Math.abs(i - first) < drawn || loose) && <Badge id={x.id} size='100%' locked={!(x.id in got)} nova={nova && x.id === start} viva />}
            </span>
          );
        })}
      </div>
      <button className={s.toggle} aria-pressed={loose} onClick={() => setLoose(v => !v)}>
        {loose ? 'Ver uma por vez' : 'Ver todas'}
      </button>

      <div className={s.about} aria-live='polite'>
        <h3>{b.name}</h3>
        <p>{b.rule}</p>
        <p className={s.when}>{mine ? when(got[b.id]!) : 'Ainda não é sua'}</p>
      </div>
      {problem && (
        <p className='error' role='alert'>
          {problem}
        </p>
      )}
      <div className={`stack ${s.actions}`}>
        {mine ? (
          <>
            <button className='btn wide' onClick={() => void wear(worn === b.id ? null : b.id)}>
              {worn === b.id ? 'Tirar do meu avatar' : 'Usar no meu avatar'}
            </button>
            <button className='btn soft wide' onClick={() => void show()}>
              {said ?? 'Mostrar para um amigo'}
            </button>
          </>
        ) : (
          <Link className='btn wide' href={WAY[b.id][0]}>
            {WAY[b.id][1]}
          </Link>
        )}
      </div>
    </div>
  );
}
