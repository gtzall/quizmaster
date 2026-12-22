'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Character, toCharacter } from '@/components/cast';
import { knownChallenges } from '@/components/quiz/Result';
import { api } from '@/lib/client/api';
import { paint } from '@/lib/client/cast';
import { useLook } from '@/lib/client/look';
import { BOT_PROFILES, DIFFICULTIES } from '@/lib/game/bot';
import type { Comparison } from '@/lib/server/challenges';
import s from './desafios.module.css';

interface Row {
  code: string;
  title: string;
  line: string;
  look: string;
}
const SHOWN = 6;

export function DesafiosClient() {
  const router = useRouter();
  const look = useLook();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [bad, setBad] = useState(false);

  useEffect(() => {
    let gone = false;
    const known = knownChallenges().slice(0, SHOWN);
    void Promise.all(
      known.map(async (k): Promise<Row | null> => {
        const got = await api<{ comparison: Comparison }>(`/api/desafios/${k.code}`, { headers: { ...(k.pass ? { 'x-passe': k.pass } : {}), ...(k.me ? { 'x-rodada': k.me } : {}) } }).catch(() => null);
        if (!got) return null;
        const { by, replies, questions, label } = got.comparison;
        const score = (a: (number | null)[]) => a.filter((x, i) => x === questions[i].correct).length;
        if (k.mine) {
          const r = replies.at(-1);
          return { code: k.code, look: r?.look ?? 'caramelo', title: r ? (replies.length > 1 ? `${replies.length} pessoas responderam` : `${r.nick ?? 'Um amigo'} respondeu`) : 'Esperando resposta', line: r ? `Você ${score(by.answers)}, ${r.nick ?? 'amigo'} ${score(r.answers)}` : label };
        }
        const me = replies.find(r => r.you);
        return { code: k.code, look: by.look, title: `Desafio de ${by.nick ?? 'um amigo'}`, line: me ? `Você ${score(me.answers)}, ${by.nick ?? 'amigo'} ${score(by.answers)}` : label };
      })
    ).then(list => !gone && setRows(list.filter((r): r is Row => !!r)));
    return () => {
      gone = true;
    };
  }, []);

  function enter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Accepts the whole link, or just the code.
    const raw = String(new FormData(e.currentTarget).get('link')).trim().toLowerCase();
    const code = /([2-9a-hjkmnp-z]{10})\/?$/.exec(raw.replace(/[\s-]/g, ''))?.[1];
    if (!code) return setBad(true);
    router.push(`/desafio/${code}`);
  }

  return (
    <div className={s.grid}>
      <section className={s.friend} style={paint(look)}>
        <div className={s.pair} aria-hidden='true'>
          <Character id={look} size='54%' look={{ x: 0.8, y: 0 }} />
          <Character id={look === 'pombo' ? 'caramelo' : 'pombo'} size='54%' look={{ x: -0.8, y: 0 }} />
        </div>
        <div className={s.paper}>
          <h2>Desafie um amigo</h2>
          <p className='muted'>Responda dez questões e mande o link. Seu amigo recebe as mesmas dez, e vocês comparam uma por uma. Não precisa de conta.</p>
          <Link className='btn wide' href='/treino?ja=1'>
            Responder as minhas dez
          </Link>
          <form onSubmit={enter} className={s.code}>
            <label htmlFor='link'>Recebeu um link?</label>
            <input className='input' id='link' name='link' placeholder='Cole aqui' autoComplete='off' required onChange={() => setBad(false)} aria-invalid={bad} />
            <button className='btn soft'>Abrir</button>
          </form>
          {bad && (
            <p className='error' role='alert'>
              Este link não parece de um desafio. Confira se veio inteiro.
            </p>
          )}
        </div>
      </section>

      <div className={s.side}>
        <section aria-labelledby='robos'>
          <h2 id='robos' className={s.h2}>
            Ou enfrente um robô agora
          </h2>
          <ul className={s.robots}>
            {DIFFICULTIES.map(d => {
              const p = BOT_PROFILES[d];
              return (
                <li key={d} style={paint(p.look)}>
                  <Link href={`/duelo?robo=${d}`}>
                    <Character id={p.look} size='82%' follow />
                    <span>
                      {p.name}
                      <small>robô {p.label.toLowerCase()}</small>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {rows && rows.length > 0 && (
          <section className='card' aria-labelledby='seus'>
            <h2 id='seus'>Seus desafios</h2>
            <ul className={s.list}>
              {rows.map(r => (
                <li key={r.code}>
                  <Link href={`/desafio/${r.code}`}>
                    <Character id={toCharacter(r.look)} size={46} />
                    <span>
                      {r.title}
                      <small>{r.line}</small>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
