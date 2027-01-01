'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Reportar } from '@/components/avisos/Reportar';
import { Favoritar } from '@/components/favoritos/Favoritar';
import { Character, type CharacterId } from '@/components/cast';
import { toCharacter } from '@/components/cast/types';
import { Choices, Segmented } from '@/components/ui/Segmented';
import type { Ficha } from '@/lib/acervo/folha';
import { chaveDe } from '@/lib/favoritos';
import { limiteDaFolha, tempo } from '@/lib/acervo/folha';
import { useAccount } from '@/lib/client/account';
import type { Tema } from '@/lib/redacao/tipos';
import { api } from '@/lib/client/api';
import { paint } from '@/lib/client/cast';
import { criar } from '@/lib/client/redacoes';
import { marcadas, useFeitas, useFolha, type Folha } from '@/lib/client/folhas';
import { contarAberta, contarRedacao } from '@/lib/client/uso';
import { formatClock } from '@/lib/game/scoring';
import { FolhaResultado } from './FolhaResultado';
import { FolhaRunner } from './FolhaRunner';
import s from './prova.module.css';
import { vezes } from './texto';

export interface ProvaDaPagina extends Ficha {
  titulo: string;
  sigla: string;
  /** The essay of this exam, when its theme was confirmed in the booklet. */
  tema: Tema | null;
  quem: CharacterId;
  anulada: 'certa' | 'fora';
  nota: string | null;
  pagina: string;
  conferidoEm: string;
  versoes: {
    nome: string;
    prova: string;
    moldura: boolean;
    linguas: string[] | null;
  }[];
}

/** What was put aside, and the way back to it. */
function Anterior({ folha: f, onVoltar }: { folha: Folha; onVoltar: () => void }) {
  return (
    <p className={`note ${s.anterior}`} role='status'>
      {f.resposta
        ? `O resultado de antes, ${f.resposta.certas} de ${f.resposta.total}, está guardado.`
        : `O cartão de antes, com ${vezes(marcadas(f), 'marcada', 'marcadas')}, está guardado.`}{' '}
      <button className='link' onClick={onVoltar}>
        {f.resposta ? 'Ver de novo' : 'Trazer de volta'}
      </button>
    </p>
  );
}

interface Convite {
  code: string;
  nick: string | null;
  look: string | null;
}

export function ProvaClient({ prova }: { prova: ProvaDaPagina }) {
  const { folha, anterior, abrir, mudar, largar, desfazer, entregar, anotar } = useFolha(prova.id);
  const feitas = useFeitas();
  const [versao, setVersao] = useState(prova.versoes[0].nome);
  const [linguaPedida, setLingua] = useState<string | null>(null);
  const [aberta, setAberta] = useState(false);
  const [convite, setConvite] = useState<Convite | 'sumiu' | null>(null);
  const { user } = useAccount();
  // A challenge compares answer sheets, so it starts without the essay.
  const [pediu, setComRedacao] = useState<boolean | null>(null);
  const comRedacao = !!prova.tema && (pediu ?? !convite);
  const v = prova.versoes.find(x => x.nome === versao)!;
  const lingua = v.linguas
    ? v.linguas.includes(linguaPedida ?? '')
      ? linguaPedida!
      : v.linguas.includes('Inglês')
        ? 'Inglês'
        : v.linguas[0]
    : undefined;

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('desafio');
    if (!code) return;
    void api<{
      prova: string;
      de: { nick: string | null; look: string } | null;
    }>(`/api/provas/desafios/${encodeURIComponent(code)}`).then(
      d =>
        setConvite(
          d.prova === prova.id
            ? { code, nick: d.de?.nick ?? null, look: d.de?.look ?? null }
            : 'sumiu'
        ),
      () => setConvite('sumiu')
    );
  }, [prova.id]);

  const comecar = (so?: number[]) => {
    const anterior = folha;
    if (so && anterior)
      abrir({
        titulo: prova.titulo,
        versao: anterior.versao,
        lingua: anterior.lingua,
        so,
        questoes: prova.questoes,
      });
    else {
      const redacao = prova.tema && comRedacao ? criar({ tema: prova.tema.id, prova: prova.id, limite: 0 }, user?.id ?? null) : null;
      contarAberta('provas');
      if (redacao) contarRedacao(redacao);
      abrir({
        titulo: prova.titulo,
        versao,
        lingua,
        desafio: convite && convite !== 'sumiu' ? convite.code : undefined,
        ...(prova.tema && { redacao }),
        questoes: prova.questoes,
      });
    }
    setAberta(true);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const doAnterior = anterior && (
    <Anterior
      folha={anterior}
      onVoltar={() => {
        desfazer();
        setAberta(!anterior.resposta);
      }}
    />
  );
  const doConvite =
    convite &&
    convite !== 'sumiu' &&
    folha?.resposta?.desafio?.code !== convite.code;
  if (folha?.resposta && !doConvite)
    return (
      <FolhaResultado
        prova={prova}
        folha={folha}
        anotar={anotar}
        onDeNovo={largar}
        onRefazer={so => comecar(so)}
        anterior={doAnterior}
      />
    );
  if (folha && !folha.resposta && (aberta || folha.ms !== null))
    return (
      <FolhaRunner
        prova={prova}
        folha={folha}
        mudar={mudar}
        entregar={entregar}
        onSair={() => setAberta(false)}
        anterior={doAnterior}
      />
    );

  const noMeio = folha && !folha.resposta ? folha : null;
  const daqui = (feitas ?? []).filter(f => f.prova === prova.id);
  const limite = limiteDaFolha(prova, comRedacao ? '' : null);
  const fatos = [
    `${prova.questoes} questões`,
    limite
      ? `${tempo(limite)}${comRedacao || (prova.redacao && !prova.tema) ? ' com a redação' : prova.tema ? ', porque tiramos 1 hora da redação' : ''}`
      : 'relógio livre',
  ];
  return (
    <div className='wrap page'>
      <nav className={s.volta} aria-label='Onde você está'>
        <Link href='/provas'>Provas</Link>
        <Link href={`/provas/${prova.banca}`}>{prova.sigla}</Link>
      </nav>
      <div className={s.prova} style={paint(prova.quem)}>
        <header className='head'>
          <div className={s.titulo}>
            <h1>{prova.titulo}</h1>
            <Favoritar
              k={chaveDe('prova', prova.id)}
              nome={prova.titulo}
              jeito='botao'
            />
          </div>
          <p className={s.como}>
            Você lê as questões no caderno oficial e marca aqui. O QuizMaster
            cuida do relógio, guarda as marcas e corrige com o gabarito da
            banca.
          </p>
        </header>

        <div className={s.opcoes} data-depois={!!noMeio}>
          {convite === 'sumiu' && (
            <p className='note'>
              Esse desafio não existe mais, mas a prova continua aqui.
            </p>
          )}
          {prova.versoes.length > 1 && (
            <Choices
              name='versao'
              legend='Qual caderno você vai usar'
              options={prova.versoes.map(x => ({
                value: x.nome,
                label: x.nome,
              }))}
              value={versao}
              onChange={setVersao}
            />
          )}
          {v.linguas && v.linguas.length > 1 && (
            <Choices
              name='lingua'
              legend='Língua estrangeira'
              options={v.linguas.map(l => ({ value: l, label: l }))}
              value={lingua!}
              onChange={setLingua}
            />
          )}
        </div>

        <section className={s.painel} aria-label='Começar'>
          <div className={s.quem}>
            <Character
              id={
                convite && convite !== 'sumiu' && convite.look
                  ? toCharacter(convite.look)
                  : prova.quem
              }
              size='100%'
              follow
              state={noMeio ? 'waiting' : 'idle'}
            />
          </div>
          <div className={s.comeco}>
            <h2>
              {noMeio
                ? 'Você parou no meio.'
                : convite && convite !== 'sumiu'
                  ? `${convite.nick ?? 'Um amigo'} chamou você.`
                  : prova.versoes.length > 1
                    ? `Caderno ${versao}`
                    : 'Cartão-resposta'}
            </h2>
            {!noMeio && prova.tema && (
              <Segmented
                name='redacao'
                legend='Fazer a redação junto'
                options={[
                  { value: 'com', label: 'Com redação' },
                  { value: 'sem', label: 'Só o cartão' },
                ]}
                value={comRedacao ? 'com' : 'sem'}
                onChange={v => setComRedacao(v === 'com')}
              />
            )}
            <p>
              {noMeio
                ? `${prova.versoes.length > 1 ? `Caderno ${noMeio.versao}, ` : ''}${vezes(marcadas(noMeio), 'marcada', 'marcadas')}. O relógio ${noMeio.pausaDesde === null ? 'está correndo' : 'está parado'}.`
                : fatos.join(', ')}
            </p>
            {noMeio && (
              <button className='btn wide' onClick={() => setAberta(true)}>
                Continuar
              </button>
            )}
            {!noMeio && (
              <button
                className='btn wide'
                disabled={folha === undefined}
                onClick={() => comecar()}
              >
                Começar a prova
              </button>
            )}
            <a
              className='btn soft wide'
              href={v.prova}
              target='_blank'
              rel='noreferrer'
            >
              Ver o caderno antes
            </a>
            {noMeio && (
              <button className={`link ${s.outro}`} onClick={() => comecar()}>
                Começar outro cartão
              </button>
            )}
            {doAnterior}
          </div>
        </section>

        <div className={s.escolhas}>
          {prova.aqui && (
            <p className='note'>
              Prefere as questões na tela?{' '}
              <Link href={`/prova?ano=${prova.ano}`}>
                Faça o ENEM {prova.ano} por área
              </Link>
              , sem abrir o caderno.
            </p>
          )}
          {daqui.length > 0 && (
            <section>
              {' '}
              <h2>Suas vezes</h2>
              <ul className={s.vezes}>
                {daqui.map(f => (
                  <li key={f.id}>
                    <strong>
                      {f.certas} de {f.total}
                    </strong>
                    <span>{new Date(f.em).toLocaleDateString('pt-BR')}</span>
                    <span>{formatClock(f.ms / 1000)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2>O que tem na prova</h2>
            <p className={s.explica}>
              Você lê as questões no caderno oficial e marca aqui. O QuizMaster
              cuida do relógio, guarda as marcas e corrige com o gabarito da
              banca.
            </p>
            <dl className={s.ficha}>
              {prova.blocos.map(b => (
                <div key={b.nome}>
                  <dt>{b.nome}</dt>
                  <dd>
                    {b.de} a {b.ate}
                  </dd>
                </div>
              ))}
              {prova.blocos.length === 0 && (
                <div>
                  <dt>Matérias</dt>
                  <dd>misturadas, sem divisão oficial</dd>
                </div>
              )}
              {prova.tema && (
                <div>
                  <dt>Redação</dt>
                  <dd>{prova.tema.tema}</dd>
                </div>
              )}
              <div>
                <dt>Tempo oficial</dt>
                <dd>
                  {prova.minutos
                    ? `${tempo(prova.minutos)}${prova.dividido ? `, junto com ${prova.dividido}` : ''}`
                    : 'o caderno não traz'}
                </dd>
              </div>
              <div>
                <dt>Questão anulada</dt>
                <dd>
                  {prova.anulada === 'certa'
                    ? 'vale para todos'
                    : 'sai da conta'}
                </dd>
              </div>
            </dl>
            {prova.nota && <p className={s.fonte}>{prova.nota}</p>}
            <p className={s.fonte}>
              Caderno e gabarito vêm da{' '}
              <a href={prova.pagina} target='_blank' rel='noreferrer'>
                página oficial
              </a>
              , conferida em{' '}
              {new Date(`${prova.conferidoEm}T12:00:00Z`).toLocaleDateString(
                'pt-BR',
                { timeZone: 'UTC' }
              )}
              . Provas oficiais não dão pontos no ranking, porque o gabarito é
              público. O QuizMaster não tem ligação com a banca.
            </p>
            <Reportar
              sobre='prova'
              id={prova.id}
              nome='esta prova'
              onde='prova'
              versao={versao}
              numeros={[prova.de, prova.de + prova.questoes - 1]}
              className={s.avisar}
            />
          </section>
        </div>
      </div>
    </div>
  );
}
