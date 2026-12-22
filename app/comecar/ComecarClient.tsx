'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CAST, Character } from '@/components/cast';
import { CastPicker } from '@/components/ranking/ProfileForm';
import { useFocusMode } from '@/components/site/Shell';
import { paint } from '@/lib/client/cast';
import { setLook, useLook } from '@/lib/client/look';
import s from './comecar.module.css';

const FIRST = [
  { href: '/treino?ja=1', title: 'Responder dez questões', line: 'um pouco de cada área' },
  { href: '/prova', title: 'Fazer uma prova', line: 'com ano, área e relógio' },
  { href: '/desafios', title: 'Desafiar alguém', line: 'um amigo ou um robô' },
];

/** Two quick questions before the first one. Both can be skipped. */
export function ComecarClient() {
  const look = useLook();
  const [step, setStep] = useState(0);
  const [cheer, setCheer] = useState(false);
  useFocusMode(true);
  useEffect(() => {
    if (!cheer) return;
    const id = window.setTimeout(() => setCheer(false), 1200);
    return () => window.clearTimeout(id);
  }, [cheer, look]);

  return (
    <div className={s.page} style={paint(look)}>
      <div className={s.bar}>
        <span className={s.steps} role='img' aria-label={`Passo ${step + 1} de 2`}>
          <i data-on />
          <i data-on={step > 0} />
        </span>
        <Link href='/treino?ja=1'>Pular</Link>
      </div>
      <div className={s.stage}>
        <div className={s.who}>
          <Character id={look} size='100%' follow state={cheer ? 'right' : step ? 'waiting' : 'idle'} />
        </div>
        <section className={s.paper} key={step}>
          {step === 0 ? (
            <>
              <h1>Quem é você na turma?</h1>
              <div className={s.pick}>
                <CastPicker
                  legend={CAST.find(c => c.id === look)!.name}
                  value={look}
                  onChange={id => {
                    setLook(id);
                    setCheer(true);
                  }}
                />
              </div>
              <button className='btn wide' onClick={() => setStep(1)}>
                Sou eu
              </button>
            </>
          ) : (
            <>
              <h1>O que você quer fazer primeiro?</h1>
              <ul className={s.first}>
                {FIRST.map(f => (
                  <li key={f.href}>
                    <Link href={f.href}>
                      {f.title}
                      <small>{f.line}</small>
                    </Link>
                  </li>
                ))}
              </ul>
              <button className='btn soft wide' onClick={() => setStep(0)}>
                Trocar de personagem
              </button>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
