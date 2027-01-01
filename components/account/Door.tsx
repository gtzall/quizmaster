'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent, type SyntheticEvent } from 'react';
import { CAST_IDS, Character, type CastId, type CharacterState } from '@/components/cast';
import { lookAt } from '@/components/cast/gaze';
import { Icon } from '@/components/ui/Icon';
import { useAccount, type SessionUser } from '@/lib/client/account';
import { useGo } from '@/lib/client/going';
import { api, messageOf } from '@/lib/client/api';
import { paint } from '@/lib/client/cast';
import { useLook } from '@/lib/client/look';
import { calm } from '@/lib/client/motion';
import { Codes } from './Codes';
import s from './door.module.css';
import { Liquid } from './Liquid';

type Kind = 'entrar' | 'cadastro' | 'recuperar';
const TEXT: Record<Kind, { title: string; lead: string; url: string; action: string }> = {
  entrar: { title: 'Oi de novo.', lead: 'A turma guardou o seu lugar.', url: '/api/auth/login', action: 'Entrar' },
  cadastro: { title: 'Vem para a turma.', lead: 'O que você já respondeu neste navegador vem junto.', url: '/api/auth/signup', action: 'Criar conta' },
  recuperar: { title: 'Esqueceu a senha?', lead: 'Use um dos códigos que você guardou ao criar a conta.', url: '/api/auth/recuperar', action: 'Trocar a senha' },
};

/**
 * Where each one stands, first the front row: middle in % of the screen, lift
 * and size in shares of the biggest bust. The other side is the mirror, with
 * the people in another order, so they really change places.
 */
const PLACES = [
  { x: 27, y: -0.05, k: 1, z: 4 },
  { x: 7, y: -0.06, k: 0.8, z: 3 },
  { x: 47, y: -0.08, k: 0.78, z: 3 },
  { x: 14.5, y: 0.5, k: 0.62, z: 2 },
  { x: 40, y: 0.48, k: 0.62, z: 2 },
  { x: 28, y: 0.86, k: 0.5, z: 1 },
];
const SHUFFLE = [0, 4, 3, 5, 1, 2];
/** On a phone: three in front, and the two of the back row where there is room. */
const PLACES_TALL = [
  { x: 32, y: 0, k: 1, z: 4 },
  { x: 60, y: -0.06, k: 0.84, z: 3 },
  { x: 8, y: -0.12, k: 0.78, z: 3 },
  { x: 84, y: -0.2, k: 0.72, z: 2 },
  { x: 46, y: 0.36, k: 0.7, z: 1 },
  { x: 73, y: 0.26, k: 0.66, z: 1 },
];

/** Where the last letter of a field is on the screen. */
function caretOf(input: HTMLInputElement): [number, number] {
  const r = input.getBoundingClientRect();
  const css = getComputedStyle(input);
  const g = document.createElement('canvas').getContext('2d')!;
  g.font = css.font;
  const left = parseFloat(css.paddingLeft);
  return [r.left + Math.min(r.width - left, left + g.measureText(input.value).width), r.top + r.height / 2];
}

/** Only a path of this site, never "//other.site". */
const safeBack = (search: string) => {
  const back = new URLSearchParams(search).get('volta');
  return back && /^\/[a-z0-9_/-]*$/i.test(back) && !back.startsWith('//') ? back : null;
};

/** Sign-in, sign-up and recovery are one place: the class on one side, the form on the other, and they trade. */
export function Door({ beta = false }: { beta?: boolean }) {
  const path = usePathname();
  const kind: Kind = path === '/cadastro' ? 'cadastro' : path === '/recuperar' ? 'recuperar' : 'entrar';
  const side = kind === 'entrar' ? 0 : 1;
  const router = useRouter();
  const push = useGo();
  const { signedIn } = useAccount();
  const look = useLook();
  const text = TEXT[kind];
  /** The closed test: an account asks for an invitation. */
  const fechado = beta && kind === 'cadastro';

  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  /** What the person is at: nothing, a field anyone can read, or the password. */
  const [at, setAt] = useState<'away' | 'field' | 'secret'>('away');
  const [won, setWon] = useState(false);
  const [jolt, setJolt] = useState(0);
  const [codes, setCodes] = useState<string[] | null>(null);
  const next = useRef('/conta');
  const crowd = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLDivElement>(null);

  /** The pages link to each other without losing where the person came from. */
  const [search, setSearch] = useState('');
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable after mount
    setSearch(window.location.search);
  }, []);

  const convite = new URLSearchParams(search).get('convite')?.slice(0, 80) ?? '';

  // The new side comes in once the shape has gone by; each one jumps to the new place.
  const was = useRef(kind);
  useEffect(() => {
    if (was.current === kind) return;
    const crossed = (was.current === 'entrar') !== (kind === 'entrar');
    was.current = kind;
    // An error of the other form says nothing here.
    setError(null);
    if (calm()) return;
    const wide = innerWidth >= 900;
    const from = crossed ? (wide ? (side ? 90 : -90) : 0) : 0;
    // On a phone the sheet stays, so nobody shows through it: only what is written on it changes.
    for (const el of wide ? [form.current!] : form.current!.firstElementChild!.children) el.animate([{ opacity: 0, transform: `translateX(${from}px)` }, { opacity: 1, transform: 'none' }], { duration: 480, delay: crossed && wide ? 330 : 60, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
    if (!crossed) return;
    crowd.current!.querySelectorAll<HTMLElement>('[data-hop]').forEach((el, i) =>
      el.animate(
        [
          { transform: 'none', easing: 'cubic-bezier(.4,0,.6,1)' },
          { transform: 'translateY(4%) scale(1.05,.93)', offset: 0.14, easing: 'cubic-bezier(.2,.7,.3,1)' },
          { transform: `translateY(-${16 + (i % 3) * 7}%) scale(.96,1.05) rotate(${side ? 5 : -5}deg)`, offset: 0.48, easing: 'cubic-bezier(.6,0,.8,.4)' },
          { transform: 'translateY(0) scale(1.05,.94)', offset: 0.78, easing: 'ease-out' },
          { transform: 'none' },
        ],
        { duration: 760, delay: i * 40 }
      )
    );
  }, [kind, side]);

  const watch = useCallback((e: SyntheticEvent<HTMLElement>) => {
    const field = e.target;
    if (!(field instanceof HTMLInputElement)) return;
    if (field.name === 'password') return setAt('secret');
    setAt('field');
    lookAt(crowd.current!, ...caretOf(field));
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const data = new FormData(e.currentTarget);
    (document.activeElement as HTMLElement | null)?.blur();
    try {
      const got = await api<{ user: SessionUser; codes?: string[] }>(text.url, { body: Object.fromEntries(data) });
      setWon(true);
      const [merged] = await Promise.all([signedIn(got.user), new Promise(r => setTimeout(r, calm() ? 0 : 850))]);
      next.current = safeBack(window.location.search) ?? (merged ? `/conta?importados=${merged}` : '/conta');
      if (got.codes) return setCodes(got.codes);
      go();
    } catch (err) {
      setWon(false);
      setError(messageOf(err));
      setJolt(n => n + 1);
      setBusy(false);
    }
  }
  function go() {
    push(next.current);
    router.refresh();
  }

  const mood: CharacterState = won ? (codes ? 'idle' : 'winner') : error ? 'wrong' : at === 'secret' && !busy ? 'shy' : busy ? 'waiting' : 'idle';
  const people: CastId[] = [look, ...CAST_IDS.filter(id => id !== look)].slice(0, PLACES.length);

  return (
    <div className={s.door} data-door data-side={side} data-beta={fechado || undefined} style={paint(look)}>
      <Liquid kind='wide' side={side} jolt={jolt} />
      <Liquid kind='tall' side={side} jolt={jolt} />
      <div className={s.crowd} ref={crowd} aria-hidden='true'>
        {/* Always in the order of the cast, so each one keeps the same element and walks. */}
        {CAST_IDS.filter(id => people.includes(id)).map(id => {
          const seat = people.indexOf(id);
          const place = side ? SHUFFLE[seat] : seat;
          const [w, t] = [PLACES[place], PLACES_TALL[place]];
          const x = (v: number) => (side ? 100 - v : v);
          return (
            <span key={id} className={s.one} data-back={place > 3} style={{ '--x': x(w.x), '--y': w.y, '--k': w.k, '--tx': x(t.x), '--ty': t.y, '--tk': t.k, '--i': seat, zIndex: w.z } as CSSProperties}>
              <span data-hop>
                <Character id={id} size='100%' follow={at === 'away'} state={mood} />
              </span>
            </span>
          );
        })}
      </div>

      <Link href='/' className={s.out} aria-label='Voltar ao início'>
        <Icon name='fechar' size={18} />
      </Link>

      <div className={s.side} ref={form}>
        {codes ? (
          <div className={s.paper}>
            <h1>Guarde estes códigos.</h1>
            <p className={s.lead}>O site não manda e-mail. Se você esquecer a senha, um deles abre a sua conta. Cada um serve uma vez, e eles só aparecem agora.</p>
            <Codes codes={codes} />
            <button className='btn wide' onClick={go}>
              Já guardei
            </button>
          </div>
        ) : (
          <form className={s.paper} onSubmit={submit} onFocus={watch} onInput={watch} onBlur={() => setAt('away')} aria-busy={busy}>
            <h1>{text.title}</h1>
            {!fechado ? (
              <p className={s.lead}>{text.lead}</p>
            ) : (
              <p className={s.beta}>
                O site está em teste: a conta é só com convite. <Link href='/estudar'>Estudar</Link> não precisa de conta. Algo deu errado? <Link href='/contato'>Conte aqui</Link>.
              </p>
            )}
            {error && (
              <p className={`error ${s.error}`} role='alert'>
                {error}
              </p>
            )}
            {fechado && (
              <div className={s.field}>
                <label htmlFor='convite'>Código do convite</label>
                {/* A link with the code in it fills this in. */}
                <input className='input' id='convite' name='convite' key={convite} defaultValue={convite} autoComplete='off' autoCapitalize='none' spellCheck={false} required maxLength={80} />
              </div>
            )}
            {kind === 'cadastro' && (
              <div className={s.field}>
                <label htmlFor='name'>Seu nome</label>
                <input className='input' id='name' name='name' autoComplete='name' required minLength={2} maxLength={60} />
              </div>
            )}
            <div className={s.field}>
              <label htmlFor='email'>E-mail</label>
              <input className='input' id='email' name='email' type='email' autoComplete='email' required maxLength={160} />
            </div>
            {kind === 'recuperar' && (
              <div className={s.field}>
                <label htmlFor='code'>Código de recuperação</label>
                <input className='input' id='code' name='code' autoComplete='off' autoCapitalize='none' spellCheck={false} placeholder='abcd-efgh-jkmn' required maxLength={40} />
              </div>
            )}
            <div className={s.field}>
              <label htmlFor='password'>{kind === 'recuperar' ? 'Senha nova' : 'Senha'}</label>
              <span className={s.secret}>
                <input
                  className='input'
                  id='password'
                  name='password'
                  type={open ? 'text' : 'password'}
                  autoComplete={kind === 'entrar' ? 'current-password' : 'new-password'}
                  required
                  minLength={kind === 'entrar' ? 1 : 8}
                  maxLength={200}
                  aria-describedby={kind === 'entrar' ? undefined : 'pw-hint'}
                />
                {/* Keeps the focus in the field, so nobody opens their eyes. */}
                <button type='button' aria-pressed={open} aria-label='Mostrar a senha' onPointerDown={e => e.preventDefault()} onClick={() => setOpen(v => !v)}>
                  {open ? 'Esconder' : 'Mostrar'}
                </button>
              </span>
              {/* After the field for the keyboard, beside the label for the eye. */}
              {kind === 'entrar' ? (
                <Link className={s.hint} href={`/recuperar${search}`}>
                  Esqueci a senha
                </Link>
              ) : (
                <span className={s.hint} id='pw-hint'>
                  8 letras ou mais
                </span>
              )}
            </div>
            <button className='btn wide' disabled={busy}>
              {busy ? 'Um momento' : text.action}
            </button>
            <p className={s.other}>
              {kind === 'entrar' ? 'Ainda não tem conta? ' : kind === 'cadastro' ? 'Já tem conta? ' : 'Lembrou? '}
              <Link href={`${kind === 'entrar' ? '/cadastro' : '/entrar'}${search}`}>{kind === 'entrar' ? 'Criar agora' : 'Entrar'}</Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
