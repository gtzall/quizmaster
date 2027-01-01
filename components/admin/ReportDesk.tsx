'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { Reading as QuestionText } from '@/components/quiz/QuestionView';
import { Segmented } from '@/components/ui/Segmented';
import { MOTIVOS, ONDES, type Motivo } from '@/lib/avisos';
import { api, messageOf } from '@/lib/client/api';
import { ASSUNTOS } from '@/lib/contato';
import type { Question } from '@/lib/questions/types';
import type { AvisoNaTela } from '@/lib/server/alvos';
import type { Acao } from '@/lib/server/avisos';
import type { RecadoLido } from '@/lib/server/recados';
import s from './desk.module.css';
import r from './reports.module.css';

const dia = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const dizer = (alvo: string, m: Motivo) => (MOTIVOS[alvo.startsWith('prova:') ? 'prova' : 'questao'] as Partial<Record<Motivo, string>>)[m];
const conta = (n: number, um: string, muitos: string) => `${n} ${n === 1 ? um : muitos}`;
const total = (a: AvisoNaTela) => Object.values(a.motivos).reduce((n, x) => n + x, 0);

/** The reported question with its key, asked for only when opened. */
function Questao({ id }: { id: string }) {
  const [q, setQ] = useState<Question | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    api<{ questao: Question }>(`/api/admin/avisos?questao=${id}`).then(
      x => setQ(x.questao),
      (e: unknown) => setErro(messageOf(e))
    );
  }, [id]);
  if (erro) return <p className='note'>{erro}</p>;
  if (!q) return <div className='skel' style={{ height: 180 }} aria-label='Buscando a questão' />;
  return (
    <div className={r.questao}>
      <QuestionText question={q} index={0} heading='h3' />
      <ul className={s.wrong}>
        {q.alternatives.map((a, i) => (
          <li key={a.letter} data-right={i === q.correct}>
            <i aria-hidden='true'>{a.letter}</i>
            <div>
              <strong>
                <span className='sr-only'>{a.letter}: </span>
                {a.text}
                {a.image && (
                  // eslint-disable-next-line @next/next/no-img-element -- remote exam image of unknown size
                  <img src={a.image} alt={`Imagem da alternativa ${a.letter}`} loading='lazy' />
                )}
              </strong>
              {i === q.correct && <p>É a certa no site.</p>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Abrir({ id }: { id: string }) {
  const [aberta, setAberta] = useState(false);
  return (
    <details onToggle={e => setAberta(e.currentTarget.open)}>
      <summary>Ver a questão</summary>
      {aberta && <Questao id={id} />}
    </details>
  );
}

function Acoes({ resolvido, ocupado, nome, agir, children }: { resolvido: boolean; ocupado: boolean; nome: string; agir: (a: Acao) => void; children?: ReactNode }) {
  const [certeza, setCerteza] = useState(false);
  return (
    <div className={s.minor}>
      <button type='button' className={`btn small ${resolvido ? 'soft' : ''}`} disabled={ocupado} onClick={() => agir(resolvido ? 'reabrir' : 'resolver')}>
        {resolvido ? 'Abrir de novo' : 'Resolvido'}
        <span className='sr-only'>: {nome}</span>
      </button>
      {children}
      {certeza ? (
        <>
          <button type='button' className='btn danger small' disabled={ocupado} onClick={() => agir('apagar')}>
            Apagar de vez
          </button>
          <button type='button' className='btn soft small' onClick={() => setCerteza(false)}>
            Cancelar
          </button>
        </>
      ) : (
        <button type='button' className='btn danger small' disabled={ocupado} onClick={() => setCerteza(true)}>
          Apagar
          <span className='sr-only'>: {nome}</span>
        </button>
      )}
    </div>
  );
}

type Tipo = 'aviso' | 'recado';

/** The open ones to read, with what was solved put away below. */
export function ReportDesk({ avisos: a0, recados: r0 }: { avisos: AvisoNaTela[]; recados: RecadoLido[] }) {
  const [avisos, setAvisos] = useState(a0);
  const [recados, setRecados] = useState(r0);
  const abertos = { aviso: avisos.filter(x => !x.resolvido).length, recado: recados.filter(x => !x.resolvido).length };
  const [vendo, setVendo] = useState<Tipo>(() => (!a0.some(x => !x.resolvido) && r0.some(x => !x.resolvido) ? 'recado' : 'aviso'));
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [feito, setFeito] = useState<{ tipo: Tipo; id: string; nome: string; acao: Acao } | null>(null);
  const falta = abertos.aviso + abertos.recado;

  async function agir(tipo: Tipo, id: string, nome: string, acao: Acao) {
    setOcupado(true);
    setErro(null);
    try {
      await api('/api/admin/avisos', { body: { tipo, id, acao } });
      const hoje = new Date().toISOString().slice(0, 10);
      const mudar = <T extends { resolvido?: string }>(l: T[], chave: (x: T) => string) =>
        acao === 'apagar' ? l.filter(x => chave(x) !== id) : l.map(x => (chave(x) === id ? { ...x, resolvido: acao === 'resolver' ? hoje : undefined } : x));
      if (tipo === 'aviso') setAvisos(l => mudar(l, x => x.alvo));
      // The server took the e-mail away with it.
      else setRecados(l => mudar(l, x => x.id).map(x => (x.id === id && acao === 'resolver' ? { ...x, email: undefined } : x)));
      setFeito({ tipo, id, nome, acao });
    } catch (e) {
      setErro(messageOf(e));
    } finally {
      setOcupado(false);
    }
  }

  const aviso = (x: AvisoNaTela) => {
    const id = x.alvo.slice(x.alvo.indexOf(':') + 1);
    return (
      <li key={x.alvo} className={`card ${r.um}`}>
        <div>
          <p className={s.tags}>
            <span className='tag'>{conta(total(x), 'aviso', 'avisos')}</span>
            {x.voltou && !x.resolvido && <span className='tag'>voltou depois de resolvido</span>}
          </p>
          <h2>{x.nome}</h2>
        </div>
        <ul className={r.motivos}>
          {(Object.entries(x.motivos) as [Motivo, number][])
            .sort((a, b) => b[1] - a[1])
            .map(([m, n]) => (
              <li key={m}>
                {dizer(x.alvo, m)} <strong>{n}</strong>
              </li>
            ))}
        </ul>
        {Object.keys(x.quais).length > 0 && (
          <p>
            {Object.entries(x.quais)
              .sort((a, b) => b[1] - a[1])
              .map(([q, n]) => `${q}${n > 1 ? ` (${n} vezes)` : ''}`)
              .join('; ')}
            .
          </p>
        )}
        {x.textos.length > 0 && (
          <ul className={r.textos}>
            {x.textos.map((t, i) => (
              <li key={i}>
                <p>{t.texto}</p>
                <small>
                  {dizer(x.alvo, t.motivo)}, {dia(t.em)}
                </small>
              </li>
            ))}
          </ul>
        )}
        <p className={r.sobre}>
          {x.desde === x.ultimo ? `Em ${dia(x.ultimo)}` : `De ${dia(x.desde)} a ${dia(x.ultimo)}`}, {x.ondes.map(o => ONDES[o]).join(', ')}. Versão {x.versao}.
        </p>
        {x.alvo.startsWith('questao:') && <Abrir id={id} />}
        <Acoes resolvido={!!x.resolvido} ocupado={ocupado} nome={x.nome} agir={a => void agir('aviso', x.alvo, x.nome, a)}>
          {x.href && (
            <Link className='btn soft small' href={x.href}>
              {x.alvo.startsWith('prova:') ? 'Abrir a prova' : 'Abrir o quiz'}
            </Link>
          )}
          {!!x.motivos.explicacao && id.startsWith('enem-') && (
            <Link className='btn soft small' href='/admin/explicacoes'>
              Ir para as explicações
            </Link>
          )}
        </Acoes>
      </li>
    );
  };
  const recado = (x: RecadoLido) => {
    const nome = `${ASSUNTOS[x.assunto]}, ${dia(x.em)}`;
    return (
      <li key={x.id} className={`card ${r.um}`}>
        <div>
          <p className={s.tags}>
            <span className='tag'>{x.email ? 'quer resposta' : 'sem e-mail'}</span>
          </p>
          <h2>{nome}</h2>
        </div>
        <p className={r.texto}>{x.texto}</p>
        <p className={r.sobre}>
          {x.pagina ? `Veio de ${x.pagina}. ` : ''}Versão {x.versao}.
          {x.email && ' O e-mail é apagado quando você marcar como resolvido. Responda antes.'}
        </p>
        <Acoes resolvido={!!x.resolvido} ocupado={ocupado} nome={nome} agir={a => void agir('recado', x.id, nome, a)}>
          {x.email && (
            <a className='btn soft small' href={`mailto:${x.email}?subject=${encodeURIComponent('Seu recado ao QuizMaster')}`}>
              Responder para {x.email}
            </a>
          )}
        </Acoes>
      </li>
    );
  };
  const lista = (resolvidos: boolean) => (vendo === 'aviso' ? avisos.filter(x => !!x.resolvido === resolvidos).map(aviso) : recados.filter(x => !!x.resolvido === resolvidos).map(recado));
  const fechados = lista(true);

  return (
    <div className={s.desk}>
      <section className={s.progress} aria-label='Quanto falta'>
        <h2 role='status'>{falta === 0 ? 'Nada esperando você.' : falta === 1 ? 'Falta 1 para resolver' : `Faltam ${falta} para resolver`}</h2>
        <Link href='/admin'>Voltar para a moderação</Link>
      </section>
      <div>
        <Segmented
          name='vendo'
          legend='O que ver'
          options={[
            { value: 'aviso', label: `Erros, ${abertos.aviso}` },
            { value: 'recado', label: `Recados, ${abertos.recado}` },
          ]}
          value={vendo}
          onChange={v => {
            setVendo(v);
            setFeito(null);
          }}
        />
      </div>
      {abertos[vendo] > 0 ? <ul className={r.lista}>{lista(false)}</ul> : <p className='note'>{vendo === 'aviso' ? 'Nenhum erro avisado em aberto.' : 'Nenhum recado em aberto.'}</p>}
      {fechados.length > 0 && (
        <details>
          <summary>{conta(fechados.length, 'resolvido', 'resolvidos')}, some em 30 dias</summary>
          <ul className={r.lista}>{fechados}</ul>
        </details>
      )}
      {(feito || erro) && (
        <div className={s.bar}>
          {erro && (
            <p className='error' role='alert'>
              {erro}
            </p>
          )}
          {feito && (
            <p className={s.count} role='status'>
              <span>
                {feito.acao === 'apagar' ? 'Apagado' : feito.acao === 'resolver' ? 'Resolvido' : 'Aberto de novo'}: {feito.nome}.
              </span>
              {feito.acao === 'resolver' && (
                <button type='button' className={`link ${r.desfazer}`} disabled={ocupado} onClick={() => void agir(feito.tipo, feito.id, feito.nome, 'reabrir')}>
                  Desfazer
                </button>
              )}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
