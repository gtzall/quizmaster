'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { Character } from '@/components/cast';
import { Segmented } from '@/components/ui/Segmented';
import { VERSAO } from '@/lib/avisos';
import { api, messageOf } from '@/lib/client/api';
import { bringUp } from '@/lib/client/motion';
import { ASSUNTOS, DIAS_CONTATO, ehAssunto, MAX_RECADO, parteDoSite, type Assunto } from '@/lib/contato';
import s from './contato.module.css';

const DICA: Record<Assunto, string> = {
  sugestao: 'O que faria você estudar melhor aqui?',
  problema: 'O que você fez, o que apareceu e em qual celular ou computador.',
  privacidade: 'O que você quer saber ou pedir sobre os seus dados.',
};
/** Short, so the three fit in one line of a small phone. */
const CURTO: Record<Assunto, string> = { sugestao: 'Sugestão', problema: 'Problema', privacidade: 'Dados' };
const focar = (e: HTMLElement | null) => {
  e?.focus({ preventScroll: true });
  bringUp(e);
};

/** The pigeon takes the message. It does not say who wrote, unless the person wants an answer. */
export function ContatoClient() {
  const [assunto, setAssunto] = useState<Assunto>('sugestao');
  const [pagina, setPagina] = useState<string>();
  const [resposta, setResposta] = useState(false);
  const [estado, setEstado] = useState<'escrevendo' | 'indo' | 'foi'>('escrevendo');
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const a = p.get('assunto');
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable after mount
    if (ehAssunto(a)) setAssunto(a);
    const de = p.get('de');
    if (de) setPagina(parteDoSite(de));
  }, []);

  async function mandar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    setErro(null);
    setEstado('indo');
    try {
      await api('/api/contato', { body: { assunto, texto: String(dados.get('texto')), email: resposta ? String(dados.get('email')) : '', versao: VERSAO, pagina } });
      setEstado('foi');
    } catch (x) {
      setErro(messageOf(x));
      setEstado('escrevendo');
    }
  }

  return (
    <div className={s.contato}>
      <div className={s.pombo} aria-hidden='true'>
        <Character id='pombo' size='100%' follow state={estado === 'foi' ? 'winner' : erro ? 'wrong' : 'idle'} />
      </div>
      {estado === 'foi' ? (
        <div className={`card ${s.foi}`} role='status'>
          <h2 ref={focar} tabIndex={-1}>
            O recado chegou.
          </h2>
          <p>{resposta ? `Se houver resposta, ela vai para o e-mail que você deixou. Ele é apagado em até ${DIAS_CONTATO} dias.` : 'Quem cuida do site vai ler. Como você não deixou e-mail, não dá para responder.'}</p>
          <div className='row'>
            <Link className='btn' href='/estudar'>
              Ir estudar
            </Link>
            <button
              type='button'
              className='btn soft'
              onClick={() => {
                setResposta(false);
                setEstado('escrevendo');
              }}
            >
              Mandar outro
            </button>
          </div>
        </div>
      ) : (
        <form className={`card ${s.form}`} onSubmit={mandar} aria-busy={estado === 'indo'}>
          <div>
            <Segmented name='assunto' legend='Sobre o que é' options={(Object.keys(ASSUNTOS) as Assunto[]).map(value => ({ value, label: CURTO[value] }))} value={assunto} onChange={setAssunto} />
          </div>
          {assunto === 'privacidade' && (
            <p className='note'>
              Baixar tudo o que guardamos ou apagar a conta dá para fazer agora, sem esperar ninguém, em <Link href='/conta'>Você</Link>.
            </p>
          )}
          {assunto === 'problema' && (
            <p className='note'>Se o erro é numa questão ou prova, use “Reportar erro” nela: o aviso já vai com o número.</p>
          )}
          <div className='field'>
            <label htmlFor='texto'>Seu recado</label>
            <textarea className='input' id='texto' name='texto' rows={5} minLength={5} maxLength={MAX_RECADO} required aria-describedby='texto-dica' placeholder={DICA[assunto]} />
            <p className='hint' id='texto-dica'>
              Não escreva senha, endereço nem dados de outra pessoa. E-mail e telefone escritos aqui são apagados.
            </p>
          </div>
          <div>
            <label className={s.quero}>
              <input type='checkbox' checked={resposta} onChange={e => setResposta(e.target.checked)} />
              Quero uma resposta por e-mail
            </label>
            {resposta && (
              <div className={`field ${s.email}`}>
                <label htmlFor='email'>E-mail para a resposta</label>
                <input className='input' id='email' name='email' type='email' autoComplete='email' required maxLength={160} aria-describedby='email-dica' />
                <p className='hint' id='email-dica'>
                  Serve só para responder este recado. Some quando ele for resolvido ou em {DIAS_CONTATO} dias, o que vier antes. Se você tem menos de 18 anos, pode ser o de um
                  responsável.
                </p>
              </div>
            )}
          </div>
          {erro && (
            <p className='error' role='alert' ref={bringUp}>
              {erro}
            </p>
          )}
          <button className='btn wide' disabled={estado === 'indo'}>
            {estado === 'indo' ? 'Mandando' : 'Mandar recado'}
          </button>
        </form>
      )}
    </div>
  );
}
