'use client';

import { useState, type FormEvent } from 'react';
import { Choices } from '@/components/ui/Segmented';
import { Sheet } from '@/components/ui/Sheet';
import { MAX_AVISO, MOTIVOS, VERSAO, type Alvo, type Motivo, type Onde } from '@/lib/avisos';
import { api, messageOf } from '@/lib/client/api';
import { bringUp } from '@/lib/client/motion';
import s from './avisos.module.css';

/** What was already reported while this page is open, so nobody sends the same thing twice without noticing. */
const mandados = new Set<string>();
const focar = (e: HTMLElement | null) => e?.focus({ preventScroll: true });

/** A way to say that something is wrong with a question or an exam. Nothing about who is saying it goes along. */
export function Reportar({ sobre, id, nome, onde, versao, numeros, className = '' }: { sobre: Alvo; id: string; /** "a questão 3", for who does not see the page. */ nome: string; onde: Onde; /** Booklet in use, for an exam. */ versao?: string; /** First and last question of the exam. */ numeros?: [number, number]; className?: string }) {
  const [aberto, setAberto] = useState(false);
  const [motivo, setMotivo] = useState<Motivo | null>(null);
  const [estado, setEstado] = useState<'escrevendo' | 'indo' | 'foi'>('escrevendo');
  const [erro, setErro] = useState<string | null>(null);
  const [ja, setJa] = useState(() => mandados.has(`${sobre}:${id}`));
  const campo = `aviso-${id}`;
  const fechar = () => setAberto(false);

  async function mandar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!motivo) return setErro('Escolha o que está errado.');
    const dados = new FormData(e.currentTarget);
    const numero = Number(dados.get('numero')) || undefined;
    setErro(null);
    setEstado('indo');
    try {
      await api('/api/avisos', { body: { sobre, id, motivo, onde, versao: VERSAO, texto: String(dados.get('texto') ?? ''), ...(sobre === 'prova' ? { versaoDaProva: versao, numero } : {}) } });
      mandados.add(`${sobre}:${id}`);
      setJa(true);
      setEstado('foi');
    } catch (x) {
      setErro(messageOf(x));
      setEstado('escrevendo');
    }
  }

  return (
    <>
      <button
        type='button'
        className={`${s.abrir} ${className}`}
        aria-haspopup='dialog'
        onClick={() => {
          setMotivo(null);
          setErro(null);
          setEstado('escrevendo');
          setAberto(true);
        }}
      >
        {ja ? 'Erro avisado' : 'Reportar erro'}
        <span className='sr-only'> n{nome}</span>
      </button>
      <Sheet open={aberto} onClose={fechar} label={`Reportar erro n${nome}`}>
        {aberto &&
          (estado === 'foi' ? (
            <div className={s.foi} role='status'>
              <h2 ref={focar} tabIndex={-1}>
                Aviso recebido.
              </h2>
              <p>Quem cuida do site vai conferir. Obrigado por avisar.</p>
              <button type='button' className='btn wide' onClick={fechar}>
                Voltar
              </button>
            </div>
          ) : (
            <form className={s.form} onSubmit={mandar} aria-busy={estado === 'indo'}>
              <h2>O que está errado?</h2>
              <Choices
                name={`motivo-${id}`}
                legend={`N${nome}`}
                options={Object.entries(MOTIVOS[sobre]).map(([value, label]) => ({ value: value as Motivo, label }))}
                value={motivo as Motivo}
                onChange={m => {
                  setMotivo(m);
                  setErro(null);
                }}
              />
              {sobre === 'prova' && motivo === 'gabarito' && (
                <div className='field'>
                  <label htmlFor={`${campo}-n`}>Número da questão</label>
                  <input className={`input ${s.numero}`} id={`${campo}-n`} name='numero' type='number' inputMode='numeric' min={numeros?.[0] ?? 1} max={numeros?.[1] ?? 200} />
                </div>
              )}
              <div className='field'>
                <label htmlFor={campo}>Quer explicar? Não precisa.</label>
                <textarea className='input' id={campo} name='texto' rows={2} maxLength={MAX_AVISO} aria-describedby={`${campo}-dica`} />
                <p className='hint' id={`${campo}-dica`}>
                  Não escreva nome, telefone nem e-mail. O aviso vai sem dizer quem mandou.
                </p>
              </div>
              {erro && (
                <p className='error' role='alert' ref={bringUp}>
                  {erro}
                </p>
              )}
              <button className='btn wide' disabled={estado === 'indo'}>
                {estado === 'indo' ? 'Mandando' : 'Mandar aviso'}
              </button>
            </form>
          ))}
      </Sheet>
    </>
  );
}
