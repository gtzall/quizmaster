'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Character } from '@/components/cast';
import { Reportar } from '@/components/avisos/Reportar';
import {
  Cartao,
  Corretor,
  focar,
  useCorrecao,
  type Bolha,
} from '@/components/quiz/Cartao';
import q from '@/components/quiz/result.module.css';
import { NaProva } from '@/components/redacao/NaProva';
import { limiteDaFolha } from '@/lib/acervo/folha';
import { api, messageOf } from '@/lib/client/api';
import { paint } from '@/lib/client/cast';
import { corpo, type Folha, type useFolha } from '@/lib/client/folhas';
import { useLook } from '@/lib/client/look';
import { shareLink } from '@/lib/client/share';
import { toCharacter } from '@/components/cast/types';
import { formatClock } from '@/lib/game/scoring';
import type { PlacarDoDesafio } from '@/lib/server/folhas';
import type { ProvaDaPagina } from './ProvaClient';
import s from './resultado.module.css';
import { lista, vezes } from './texto';

const dia = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('pt-BR', { timeZone: 'UTC' });

/** The corrected sheet. No ranking points: the key is on the board's own site. */
export function FolhaResultado({
  prova,
  folha,
  anotar,
  onDeNovo,
  onRefazer,
  anterior,
}: {
  prova: ProvaDaPagina;
  folha: Folha;
  anotar: ReturnType<typeof useFolha>['anotar'];
  onDeNovo: () => void;
  onRefazer: (so: number[]) => void;
  anterior: ReactNode;
}) {
  const look = useLook();
  const r = folha.resposta!;
  const taxa = r.total ? r.certas / r.total : 0;
  const erradas = r.itens.filter(i => !i.ok && i.certa !== '*').map(i => i.n);
  const vazias = r.itens
    .filter(i => !i.marcada && i.certa !== '*')
    .map(i => i.n);
  const marcadasErradas = erradas.filter(n => !vazias.includes(n));
  const anuladas = r.itens.filter(i => i.certa === '*').map(i => i.n);
  const tempo = Math.round((folha.ms ?? 0) / 1000);
  const limite = limiteDaFolha(prova, folha.redacao);
  const alem = !folha.so && limite ? tempo - limite * 60 : 0;
  const titulo =
    r.certas === r.total
      ? 'Gabaritou.'
      : folha.so
        ? 'Revisão feita.'
        : taxa >= 0.7
          ? 'Mandou bem.'
          : taxa >= 0.4
            ? 'No caminho.'
            : 'Essa foi difícil.';
  const bolhas = useMemo(
    () =>
      r.itens.map(
        (i): Bolha => ({
          n: i.n,
          marca: i.marcada,
          certa: i.certa,
          vale: i.ok,
          como:
            i.certa === '*'
              ? 'anulada'
              : i.ok
                ? 'certa'
                : i.marcada
                  ? 'errada'
                  : 'branco',
        })
      ),
    [r.itens]
  );
  const { tempos, fim, chegou } = useCorrecao(folha.id, bolhas.length);
  /** What is below the sheet comes in parts, one per pause, so the end of the correction does not stop the screen. */
  const [parte, setParte] = useState(tempos ? 0 : 3);
  useEffect(() => {
    if (!fim || parte > 2) return;
    const id = window.setTimeout(() => setParte(parte + 1), parte ? 120 : 420);
    return () => window.clearTimeout(id);
  }, [fim, parte]);

  return (
    <div
      className={`wrap ${q.page}`}
      style={paint(look)}
      data-corrigindo={!fim}
    >
      <div className={q.peak}>
        <Corretor
          look={look}
          bolhas={bolhas}
          tempos={tempos}
          certas={r.certas}
          total={r.total}
          state={
            r.certas === r.total ? 'winner' : taxa >= 0.4 ? 'right' : 'wrong'
          }
        />
        <section className={q.sheet} aria-labelledby='resultado'>
          <h1 id='resultado' ref={chegou ? focar : undefined} tabIndex={-1}>
            {fim ? titulo : 'Corrigindo.'}
          </h1>
          <p className={`muted ${q.fato}`}>
            {prova.titulo}, em {formatClock(tempo)}.
            {r.branco > 0 &&
              ` Você deixou ${vezes(r.branco, 'questão', 'questões')} em branco.`}
          </p>
          <span className='sr-only' role='status'>
            {fim && `${titulo} ${r.certas} de ${r.total}.`}
          </span>
          <Cartao id={folha.id} bolhas={bolhas} tempos={tempos} />
          {alem > 0 && (
            <p className={`note ${q.extra}`}>
              Você passou {formatClock(alem)} do tempo oficial.
            </p>
          )}
          {anuladas.length > 0 && (
            <p className={`note ${q.extra}`}>
              {anuladas.length === 1
                ? `A ${anuladas[0]} foi anulada`
                : `A ${lista(anuladas)} foram anuladas`}{' '}
              pela banca e{' '}
              {prova.anulada === 'certa'
                ? (anuladas.length === 1 ? 'conta' : 'contam') +
                  ' como certa para todos.'
                : 'não ' +
                  (anuladas.length === 1 ? 'entra' : 'entram') +
                  ' na conta.'}
            </p>
          )}
          <div className={`stack ${q.actions}`}>
            {erradas.length > 0 && (
              <button className='btn wide' onClick={() => onRefazer(erradas)}>
                Refazer{' '}
                {erradas.length === 1
                  ? `a ${erradas[0]}`
                  : `as ${erradas.length} que faltaram`}
              </button>
            )}
            {!folha.so && (
              <Desafiar prova={prova} folha={folha} anotar={anotar} />
            )}
            <button className='btn soft wide' onClick={onDeNovo}>
              Voltar para a prova
            </button>
          </div>
          {anterior}
          <p className='note'>
            Provas oficiais não dão pontos no ranking, porque o gabarito é
            público. O resultado fica no seu histórico
            {prova.banca === 'enem'
              ? '. São acertos, não a nota do ENEM, que usa outra conta'
              : ''}
            .
          </p>
        </section>
      </div>

      {/* Everything below waits for the last bubble: it would tell the end, and cost frames. */}
      {parte > 0 && (
        <>
          {folha.redacao && <NaProva id={folha.redacao} />}
          {r.desafio && <Placar folha={folha} />}

          {parte > 1 && <div className={q.next}>
            {r.blocos.length > 1 && (
              <section className='card'>
                <h2>Por matéria</h2>
                <ul className={q.areas}>
                  {r.blocos.map(b => (
                    <li key={b.nome}>
                      <span>{b.nome}</span>
                      <strong>
                        {b.certas} de {b.total}
                      </strong>
                      <i
                        style={{ '--v': b.certas / b.total } as React.CSSProperties}
                        aria-hidden='true'
                      />
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {r.blocos.length === 0 && (
              <section className='card'>
                <h2>Por matéria</h2>
                <p>
                  {prova.banca === 'fuvest' || prova.banca === 'unicamp'
                    ? `A ${prova.sigla} mistura as matérias na prova, e o gabarito dela não diz de qual é cada questão.`
                    : 'O material oficial que lemos não diz onde começa e termina cada matéria nesta prova.'}{' '}
                  Por isso aqui só tem o total.
                </p>
                <Link className='btn soft' href='/treino' style={{ marginTop: 16 }}>
                  Treinar por matéria
                </Link>
              </section>
            )}
            {erradas.length > 0 && (
              <section className='card'>
                <h2>Para rever</h2>
                {marcadasErradas.length > 0 && (
                  <p>Refaça a {lista(marcadasErradas)}.</p>
                )}
                {vazias.length > 0 && (
                  <p className='muted'>Em branco: {lista(vazias)}.</p>
                )}
              </section>
            )}
          </div>}

          {parte > 2 && <section className={`card ${s.gabarito}`}>
            <h2>Gabarito</h2>
            <p className='muted'>
              Lido do{' '}
              <a href={r.gabarito} target='_blank' rel='noreferrer'>
                arquivo oficial
              </a>{' '}
              em {dia(r.conferidoEm)}. A letra de cima é a sua, a de baixo é a
              certa.
            </p>
            <ol>
              {r.itens.map(i => {
                const como =
                  i.certa === '*'
                    ? 'anulada'
                    : i.ok
                      ? 'certa'
                      : i.marcada
                        ? 'errada'
                        : 'branco';
                return (
                  <li key={i.n} data-como={como}>
                    <span className='sr-only'>
                      Questão {i.n}, {como === 'branco' ? 'em branco' : como},{' '}
                      {i.marcada ? `você marcou ${i.marcada}` : 'sem marca'},{' '}
                      {i.certa === '*' ? '' : `gabarito ${i.certa}`}
                    </span>
                    <span aria-hidden='true'>
                      <small>{i.n}</small>
                      <b data-vazia={!i.marcada}>{i.marcada ?? 'vazia'}</b>
                      <em>{i.certa === '*' ? 'anulada' : i.certa}</em>
                    </span>
                  </li>
                );
              })}
            </ol>
            <Reportar
              sobre='prova'
              id={prova.id}
              nome='esta prova'
              onde='resultado'
              versao={folha.versao}
              numeros={[prova.de, prova.de + prova.questoes - 1]}
              className={s.avisar}
            />
          </section>}
        </>
      )}
    </div>
  );
}

function Desafiar({
  prova,
  folha,
  anotar,
}: {
  prova: ProvaDaPagina;
  folha: Folha;
  anotar: ReturnType<typeof useFolha>['anotar'];
}) {
  const [rotulo, setRotulo] = useState('Desafiar um amigo');
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const code = folha.resposta?.desafio?.code;
  const link = code
    ? `${window.location.origin}${window.location.pathname}?desafio=${code}`
    : null;
  async function ir() {
    setOcupado(true);
    setErro(null);
    try {
      let url = link;
      if (!url) {
        const d = await api<{ code: string; passe: string }>(
          '/api/provas/desafios',
          { body: { ...corpo(folha), desafio: undefined } }
        );
        anotar({ desafio: { ...d, placar: [] } });
        url = `${window.location.origin}${window.location.pathname}?desafio=${d.code}`;
      }
      const feito = await shareLink(
        url,
        `Fiz a prova ${prova.titulo}. Quero ver você.`
      );
      setRotulo(
        feito === 'copied'
          ? 'Link copiado'
          : feito === 'shared'
            ? 'Mandado'
            : 'Desafiar um amigo'
      );
    } catch (e) {
      setErro(messageOf(e));
    } finally {
      setOcupado(false);
    }
  }
  return (
    <>
      <button
        className='btn soft wide'
        disabled={ocupado}
        onClick={() => void ir()}
      >
        {ocupado ? 'Montando o link' : rotulo}
      </button>
      {link && (
        <input
          className='input'
          readOnly
          value={link}
          aria-label='Link do desafio'
          onFocus={e => e.currentTarget.select()}
        />
      )}
      {erro && (
        <p className='error' role='alert'>
          {erro}
        </p>
      )}
    </>
  );
}

function Placar({ folha }: { folha: Folha }) {
  const { code, passe, placar } = folha.resposta!.desafio!;
  const [gente, setGente] = useState<PlacarDoDesafio>(placar);
  useEffect(() => {
    void api<{ placar: PlacarDoDesafio | null }>(
      `/api/provas/desafios/${code}`,
      { headers: { 'x-passe': passe, 'x-folha': folha.id } }
    ).then(
      r => r.placar && setGente(r.placar),
      () => undefined
    );
  }, [code, folha.id, passe]);
  if (!gente.length) return null;
  return (
    <section className={`card ${s.placar}`}>
      <h2>Desafio</h2>
      <p className='muted'>
        {gente.length === 1
          ? 'Só você por enquanto. Mande o link para um amigo fazer a mesma prova.'
          : 'Quem já fez esta prova pelo link.'}
      </p>
      <ol>
        {gente.map((g, i) => (
          <li key={i} style={paint(toCharacter(g.look))} data-voce={g.voce}>
            <Character id={toCharacter(g.look)} size={64} />
            <span>
              {g.voce ? 'Você' : (g.nick ?? 'Um amigo')}
              <small>{formatClock(g.ms / 1000)}</small>
            </span>
            <strong>
              {g.certas} de {g.total}
            </strong>
          </li>
        ))}
      </ol>
    </section>
  );
}
