'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Character } from '@/components/cast';
import { Choices, Segmented } from '@/components/ui/Segmented';
import { Sheet } from '@/components/ui/Sheet';
import { AoVoltar } from '@/lib/client/online';
import { paint } from '@/lib/client/cast';
import { useGo } from '@/lib/client/going';
import { criar, useRedacoes } from '@/lib/client/redacoes';
import { CARTILHA, COMPETENCIAS } from '@/lib/redacao/criterios';
import { linhasDe } from '@/lib/redacao/linhas';
import { pontos, proximo, quantasLinhas, total } from '@/lib/redacao/regras';
import { nomeDoTema, propostaDe, temaDe, TEMAS } from '@/lib/redacao/temas';
import type { Redacao, Tema } from '@/lib/redacao/tipos';
import { Pagina } from './Pagina';
import { Apagar, linkDa } from './Pronta';
import s from './redacao.module.css';

const dia = (ms: number) => new Date(ms).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });
const paginaDe = (r: Redacao) => <Pagina linhas={r.modo === 'papel' ? [] : linhasDe(r.texto, r.letra)} cabe={r.letra} contadas={r.modo === 'papel' ? (r.linhasNoPapel ?? 0) : 0} />;

export function RedacaoClient() {
  const { lista, falhou, abrir, apagar, uid } = useRedacoes();
  const [escolhido, setEscolhido] = useState<Tema | null>(null);
  const [outras, setOutras] = useState<'regular' | 'outras'>('regular');
  const aberta = lista?.find(r => r.estado !== 'feita') ?? null;
  const feitas = useMemo(() => (lista ?? []).filter(r => r.estado === 'feita'), [lista]);
  const vezes = useMemo(() => {
    const n = new Map<string, number>();
    for (const r of feitas) n.set(r.tema, (n.get(r.tema) ?? 0) + 1);
    return n;
  }, [feitas]);
  const treinar = feitas[0] && proximo(feitas[0]);
  const suas = useRef<HTMLElement>(null);
  // Read by the page itself on the next visit, before the scripts.
  useEffect(() => {
    if (!lista) return;
    const e = suas.current;
    try {
      if (e) localStorage.setItem('qm.redacoes.alto.v1', JSON.stringify([innerWidth, Math.round(e.offsetHeight + parseFloat(getComputedStyle(e).marginTop))]));
      else localStorage.removeItem('qm.redacoes.alto.v1');
    } catch {
      // Storage blocked: the themes move once.
    }
  }, [lista]);
  const sortear = () => {
    const livres = TEMAS.filter(t => !vezes.has(t.id));
    const de = livres.length ? livres : TEMAS;
    setEscolhido(de[Math.floor(Math.random() * de.length)]);
  };

  return (
    <div className='wrap page' style={paint('pombo')}>
      <section className={s.abre}>
        <div className={s.fala}>
          <h1>Redação</h1>
          <p>
            {aberta
              ? `Você parou em “${temaDe(aberta.tema)?.tema}”, com ${quantasLinhas(aberta) ?? 0} ${quantasLinhas(aberta) === 1 ? 'linha' : 'linhas'}.`
              : 'Um tema que caiu no ENEM, a folha de 30 linhas e uma revisão pelas cinco competências. Quem dá a nota é você.'}
          </p>
          <div className='row'>
            {aberta && (
              <Link className='btn' href={linkDa(aberta.id)}>
                {aberta.estado === 'revisando' ? 'Continuar a revisão' : 'Continuar a redação'}
              </Link>
            )}
            <button className={`btn ${aberta ? s.claro : ''}`} onClick={sortear}>
              Sortear um tema
            </button>
            {!aberta && (
              <a className={`btn ${s.claro}`} href='#temas'>
                Escolher o tema
              </a>
            )}
          </div>
        </div>
        <div className={s.carta} aria-hidden='true'>
          <div className={s.pombo}>
            <Character id='pombo' size='100%' follow state={aberta ? 'waiting' : 'idle'} />
          </div>
          <div className={s.papel}>{aberta ? paginaDe(aberta) : <Pagina linhas={[]} cabe={80} />}</div>
        </div>
      </section>

      {falhou && (
        <p className={`note ${s.aviso}`} role='alert'>
          <AoVoltar faz={() => void abrir()} />
          {falhou} Aqui estão só as redações guardadas neste aparelho.{' '}
          <button className='link' onClick={() => void abrir()}>
            Tentar de novo
          </button>
        </p>
      )}

      {!lista && <div id='lugar-redacoes' suppressHydrationWarning />}
      {lista && lista.length > 0 && (
        <section ref={suas} className={s.parte} aria-labelledby='suas'>
          <h2 id='suas'>Suas redações</h2>
          {treinar && (
            <p className={s.treinar}>
              Próximo treino: <strong>{treinar.competencia.nome.toLowerCase()}</strong>. {(treinar.faltou[0] ?? treinar.competencia.perguntas[0]).treino}
            </p>
          )}
          {feitas.length > 1 && <Caminho feitas={feitas} />}
          <ul className={s.lista}>
            {lista.map(r => (
              <Linha key={r.id} r={r} lista={lista} onApagar={() => apagar(r.id)} />
            ))}
          </ul>
          {!uid && (
            <p className='muted'>
              Só este navegador tem estas redações. <Link href='/cadastro'>Com uma conta</Link>, elas vão com você.
            </p>
          )}
        </section>
      )}

      <section className={s.parte} id='temas' aria-labelledby='titulo-temas'>
        <div className={s.cabeca}>
          <h2 id='titulo-temas'>Temas oficiais</h2>
          <Segmented
            name='aplicacao'
            legend='Qual aplicação'
            options={[
              { value: 'regular', label: 'Regular' },
              { value: 'outras', label: 'Outras provas' },
            ]}
            value={outras}
            onChange={setOutras}
          />
        </div>
        <ul className={s.temas}>
          {TEMAS.filter(t => !t.aplicacao === (outras === 'regular')).map(t => (
            <li key={t.id}>
              <button onClick={() => setEscolhido(t)}>
                <b>{t.ano}</b>
                <span>
                  {t.tema}
                  {(t.aplicacao || vezes.has(t.id)) && <small>{[t.aplicacao, vezes.has(t.id) && (vezes.get(t.id) === 1 ? 'você já fez' : `você fez ${vezes.get(t.id)} vezes`)].filter(Boolean).join(', ')}</small>}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className={s.fonte}>
          O texto de cada tema foi lido no caderno do INEP em 24 de dezembro de 2026. Os textos de apoio são de outros autores, então ficam no caderno: cada tema leva até a página. As perguntas da revisão seguem a{' '}
          <a href={CARTILHA.pagina} target='_blank' rel='noreferrer'>
            {CARTILHA.nome}
          </a>
          , resumida com as nossas palavras. O QuizMaster não tem ligação com o INEP.
        </p>
      </section>

      <Sheet open={!!escolhido} onClose={() => setEscolhido(null)} label='Começar a redação'>
        {escolhido && <Comecar key={escolhido.id} tema={escolhido} uid={uid} />}
      </Sheet>
    </div>
  );
}

function Comecar({ tema, uid }: { tema: Tema; uid: string | null }) {
  const ir = useGo();
  const [modo, setModo] = useState<Redacao['modo']>('tela');
  const [tempo, setTempo] = useState('conta');
  return (
    <div className={s.comecar}>
      <p className='muted'>{nomeDoTema(tema)}</p>
      <h2>{tema.tema}</h2>
      <a className={s.proposta} href={propostaDe(tema)} target='_blank' rel='noreferrer'>
        Textos de apoio, na página {tema.pagina} do caderno
      </a>
      <Choices
        name='modo'
        legend='Onde você vai escrever'
        options={[
          { value: 'tela', label: 'Na tela' },
          { value: 'papel', label: 'No papel' },
        ]}
        value={modo}
        onChange={setModo}
      />
      <Choices
        name='tempo'
        legend='Relógio'
        options={[
          { value: 'conta', label: 'Só contar' },
          { value: '60', label: '1 hora' },
          { value: '90', label: '1 h 30' },
          { value: '0', label: 'Sem relógio' },
        ]}
        value={tempo}
        onChange={setTempo}
      />
      <p className='hint'>O ENEM dá um tempo só para o dia todo, sem separar a redação.</p>
      <button className='btn wide' onClick={() => ir(linkDa(criar({ tema: tema.id, modo, limite: tempo === 'conta' ? null : Number(tempo) }, uid)))}>
        Começar
      </button>
    </div>
  );
}

function Linha({ r, lista, onApagar }: { r: Redacao; lista: Redacao[]; onApagar: () => Promise<void> }) {
  const tema = temaDe(r.tema);
  let versao = 1;
  for (let de = r.de; de; de = lista.find(x => x.id === de)?.de ?? null) versao++;
  const p = pontos(r);
  const t = total(r);
  return (
    <li>
      <Link href={linkDa(r.id)} className={s.item}>
        <span className={s.folhinha}>{paginaDe(r)}</span>
        <span className={s.sobre}>
          <strong>{tema?.tema}</strong>
          <small>
            {dia(r.criada)}
            {versao > 1 && `, versão ${versao}`}
            {r.prova && ', dentro da prova'}
          </small>
        </span>
        {r.estado === 'feita' ? (
          <span className={s.pontos}>
            <b>{t}</b>
            <span aria-hidden='true'>
              {p.map((n, i) => (
                <i key={i} style={{ '--v': (n ?? 0) / 200 } as React.CSSProperties} />
              ))}
            </span>
            <span className='sr-only'>
              pontos na sua avaliação. {COMPETENCIAS.map((c, i) => `${c.nome}, ${p[i] ?? 0}`).join('. ')}
            </span>
          </span>
        ) : (
          <span className={s.meio}>{r.estado === 'revisando' ? 'Falta revisar' : 'No meio'}</span>
        )}
      </Link>
      <Apagar className={`link ${s.apagar}`} onApagar={onApagar} />
    </li>
  );
}

/** Each competency along the last essays, the oldest first. */
function Caminho({ feitas }: { feitas: Redacao[] }) {
  const ultimas = feitas.slice(0, 8).toReversed();
  return (
    <dl className={s.caminho}>
      {COMPETENCIAS.map((c, i) => {
        const v = ultimas.map(r => pontos(r)[i] ?? 0);
        return (
          <div key={c.numero}>
            <dt>{c.curto}</dt>
            <dd>
              <span aria-hidden='true'>
                {v.map((n, j) => (
                  <i key={j} style={{ '--v': n / 200 } as React.CSSProperties} />
                ))}
              </span>
              <b>{v.at(-1)}</b>
              <span className='sr-only'>agora. Antes: {v.slice(0, -1).join(', ')}</span>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
