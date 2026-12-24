'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Character, type CharacterId } from '@/components/cast';
import { lista as juntas, vezes } from '@/components/provas/texto';
import { PracticeRunner } from '@/components/quiz/PracticeRunner';
import { Host } from '@/components/quiz/Setup';
import { Lost } from '@/components/site/Lost';
import { Crescer } from '@/components/ui/Crescer';
import { Choices } from '@/components/ui/Segmented';
import { bancaDe } from '@/lib/acervo/bancas';
import { caminho, type Ficha } from '@/lib/acervo/folha';
import { useAccount } from '@/lib/client/account';
import { api } from '@/lib/client/api';
import { paint } from '@/lib/client/cast';
import { adiantar, useFavoritos, type Cedo } from '@/lib/client/favoritos';
import { abertas, marcadas, useFeitas } from '@/lib/client/folhas';
import { AoVoltar } from '@/lib/client/online';
import { useLook } from '@/lib/client/look';
import { useSession } from '@/lib/client/useSession';
import { chaveDe, melhorGrade, POUCOS, type QuestaoFavorita } from '@/lib/favoritos';
import { AREA_LABEL, type Area } from '@/lib/questions/types';
import type { QuizSummary } from '@/lib/server/quizzes';
import { Favoritar } from './Favoritar';
import { QuestaoAberta } from './QuestaoAberta';
import s from './favoritos.module.css';

interface Cartoes extends Cedo {
  chaves: string[];
  /** Other exams of the same boards, while the list is short. */
  perto: Ficha[];
  provas: Ficha[];
  questoes: QuestaoFavorita[];
  quizzes: QuizSummary[];
}
const DA_AREA: Record<string, CharacterId> = {
  linguagens: 'gotica',
  'ciencias-humanas': 'caramelo',
  'ciencias-natureza': 'nerd',
  matematica: 'skatista',
};
const DOS_QUIZZES: CharacterId[] = ['estilosa', 'descolado', 'bruxa', 'pombo'];
const MAX_RODADA = 45;
/** Also what the page says while it opens, so an empty list changes nothing on screen. */
const COMO = 'Toque na fita de uma prova, de uma questão ou de um quiz, e fica tudo aqui.';
/** From here on it is worth choosing what to see. */
const MUITOS = 7;
type Janela = Window & { __qmFavoritos?: Promise<Cartoes | null> };

/** What was marked with the ribbon: exams stand like columns with their answer sheet on them, questions are lines of a sheet. */
export function FavoritosClient() {
  const { lista, falhou, abrir, alternar } = useFavoritos();
  const { user, ready } = useAccount();
  const look = useLook();
  const feitas = useFeitas();
  const rodada = useSession('favoritas');
  const [cartoes, setCartoes] = useState<Cartoes | null>(null);
  /** The early answer already says who is signed in, before the account does. */
  const conta = ready ? !!user : !!cartoes?.uid;
  const [erro, setErro] = useState(false);
  /** The page asks for the cards before the scripts arrive (app/favoritos/page.tsx). True until that answer is read. */
  const [cedo, setCedo] = useState(true);
  const [filtro, setFiltro] = useState({ tipo: 'tudo', de: 'todas' });
  const [aberta, setAberta] = useState<{ q: QuestaoFavorita; cartao: HTMLElement } | null>(null);
  const [tirado, setTirado] = useState<string | null>(null);
  const [folhas, setFolhas] = useState<Record<string, string>>({});
  // Every key ever seen here: taking one off does not ask for the cards again, and undoing finds its card waiting.
  const [vistas, setVistas] = useState<string[]>([]);
  const [antes, setAntes] = useState<string[] | null>(null);
  const chaves = useMemo(() => lista?.map(f => f.k) ?? null, [lista]);
  if (chaves && chaves !== antes) {
    setAntes(chaves);
    const novas = chaves.filter(k => !vistas.includes(k));
    if (novas.length) setVistas([...vistas, ...novas]);
    const saiu = antes?.find(k => !chaves.includes(k));
    if (saiu) setTirado(saiu);
    else if (tirado && chaves.includes(tirado)) setTirado(null);
  }

  const buscar = useCallback(() => {
    setErro(false);
    api<Cartoes>('/api/favoritos/cartoes', { body: { chaves: vistas } }).then(setCartoes, () => setErro(vistas.length > 0));
  }, [vistas]);
  const faltam = vistas.some(k => !cartoes?.chaves.includes(k));
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- asks the server for the cards
    if (!cedo && (faltam || !cartoes)) buscar();
  }, [buscar, cartoes, cedo, faltam]);
  useEffect(() => {
    const w = window as Janela;
    const pedido = w.__qmFavoritos;
    delete w.__qmFavoritos;
    void Promise.resolve(pedido).then(r => {
      if (r) {
        adiantar(r);
        setCartoes(r);
      }
      setCedo(false);
    });
    const p = new URLSearchParams(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable after mount
    setFiltro({ tipo: p.get('tipo') ?? 'tudo', de: p.get('de') ?? 'todas' });
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- storage is only readable after mount
    setFolhas(Object.fromEntries(Object.values(abertas()).map(f => [f.prova, f.marcas])));
  }, [rodada.session.status]);

  if (falhou || erro)
    return (
      <Lost
        alert
        who='tilt'
        state='wrong'
        title='Os favoritos não abriram.'
        actions={
          <button className='btn' onClick={() => (falhou ? void abrir() : buscar())}>
            Tentar de novo
          </button>
        }
      >
        <AoVoltar faz={() => (falhou ? void abrir() : buscar())} />
        Eles continuam guardados. Confira a internet: quando ela voltar, eles abrem sozinhos.
      </Lost>
    );
  if (!lista || (lista.length > 0 && !cartoes))
    return (
      <div className='wrap page' style={{ minHeight: '110svh' }} aria-busy='true'>
        <section className={s.topo} style={paint(look)}>
          <div className={s.eu}>
            <Character id={look} size='100%' state='waiting' />
          </div>
          <div className={s.fala}>
            <h1>Favoritos</h1>
            <p>{COMO}</p>
            <div className='row'>
              <span className={`btn ${s.claro}`} aria-hidden='true'>
                &nbsp;
              </span>
            </div>
          </div>
        </section>
        <div className='skel' style={{ height: 360, borderRadius: 38, marginTop: 40 }} />
      </div>
    );

  const tem = (k: string) => lista.findIndex(f => f.k === k);
  const emOrdem = <T extends { id: string }>(tipo: 'prova' | 'questao' | 'quiz', l: T[] = []) =>
    l.filter(x => tem(chaveDe(tipo, x.id)) >= 0).sort((a, b) => tem(chaveDe(tipo, a.id)) - tem(chaveDe(tipo, b.id)));
  const provas = emOrdem('prova', cartoes?.provas);
  const questoes = emOrdem('questao', cartoes?.questoes);
  const quizzes = emOrdem('quiz', cartoes?.quizzes);
  const total = provas.length + questoes.length + quizzes.length;

  // Only what exists is offered, each with how many it brings, so no choice leads to an empty page.
  const tipos = [
    { value: 'tudo', label: 'Tudo', n: total },
    { value: 'provas', label: 'Provas', n: provas.length },
    { value: 'questoes', label: 'Questões', n: questoes.length },
    { value: 'quizzes', label: 'Quizzes', n: quizzes.length },
  ].filter(t => t.n > 0);
  const filtra = total >= MUITOS;
  const tipo = filtra && tipos.some(t => t.value === filtro.tipo) ? filtro.tipo : tipos.length === 2 ? tipos[1].value : 'tudo';
  const contar = (l: string[], nome: (v: string) => string) => [...new Set(l)].map(v => ({ value: v, label: nome(v), n: l.filter(x => x === v).length })).sort((a, b) => b.n - a.n);
  const partes = !filtra
    ? []
    : tipo === 'provas'
      ? contar(provas.map(p => p.banca), v => bancaDe(v)!.nome)
      : tipo === 'questoes'
        ? contar(questoes.map(q => q.area), v => AREA_LABEL[v as Area])
        : [];
  const parte = partes.length > 1 && partes.some(p => p.value === filtro.de) ? filtro.de : 'todas';
  const filtrar = (t: string, d: string) => {
    setFiltro({ tipo: t, de: d });
    const p = new URLSearchParams();
    if (t !== 'tudo') p.set('tipo', t);
    if (d !== 'todas') p.set('de', d);
    window.history.replaceState(null, '', p.size ? `?${p}` : window.location.pathname);
  };
  const comNota = (l: { value: string; label: string; n: number }[]) => l.map(({ n, ...o }) => ({ ...o, note: String(n) }));
  const asProvas = tipo === 'tudo' || tipo === 'provas' ? provas.filter(p => parte === 'todas' || p.banca === parte) : [];
  const asQuestoes = tipo === 'tudo' || tipo === 'questoes' ? questoes.filter(q => parte === 'todas' || q.area === parte) : [];
  const osQuizzes = tipo === 'tudo' || tipo === 'quizzes' ? quizzes : [];
  const poucas = asProvas.length <= POUCOS;
  const perto = lista.length <= POUCOS ? (cartoes?.perto.filter(p => tem(chaveDe('prova', p.id)) < 0) ?? []) : [];
  const sumidos = lista.length - provas.length - questoes.length - quizzes.length;
  const responder = (ids: string[]) => rodada.open({ source: 'favoritas', mode: 'treino', ids: ids.slice(0, MAX_RODADA).join(','), count: Math.min(MAX_RODADA, ids.length) }, 'treino', 'Suas favoritas');
  const aviso = tirado && (
    <p className={`note ${s.aviso}`} role='status'>
      Saiu dos favoritos.{' '}
      <button className='link' onClick={() => void alternar(tirado).catch(() => undefined)}>
        Desfazer
      </button>
    </p>
  );

  const vazio = lista.length === 0;
  const tela = (
    <div className='wrap page'>
      <section className={s.topo} style={paint(look)}>
        <div className={s.eu}>
          <Character id={look} size='100%' follow state={rodada.waiting ? 'waiting' : 'idle'} />
        </div>
        <div className={s.fala}>
          <h1>Favoritos</h1>
          {vazio ? (
            <p>{COMO}</p>
          ) : (
            <p>
              {juntas(
                [provas.length && vezes(provas.length, 'prova', 'provas'), questoes.length && vezes(questoes.length, 'questão', 'questões'), quizzes.length && vezes(quizzes.length, 'quiz', 'quizzes')].filter((x): x is string => !!x)
              )}{' '}
              com a sua fita.{conta ? '' : ' Só neste navegador, até você entrar.'}
            </p>
          )}
          <div className='row'>
            {rodada.waiting ? (
              <button className='btn' onClick={() => rodada.play(rodada.waiting!)}>
                Continuar de onde parou
              </button>
            ) : questoes.length > 0 ? (
              <button className='btn' onClick={() => responder((asQuestoes.length ? asQuestoes : questoes).map(q => q.id))}>
                {(asQuestoes.length || questoes.length) === 1 ? 'Responder a questão' : `Responder as ${Math.min(MAX_RODADA, asQuestoes.length || questoes.length)} questões`}
              </button>
            ) : (
              <Link className='btn' href='/provas'>
                {vazio ? 'Ver as provas' : 'Achar mais provas'}
              </Link>
            )}
            {!conta && (
              <Link className={`btn ${s.claro}`} href='/entrar?volta=/favoritos'>
                Entrar
              </Link>
            )}
          </div>
        </div>
      </section>
      {aviso}
      {sumidos > 0 && <p className={`note ${s.aviso}`}>{sumidos === 1 ? 'Um favorito não está aberto agora' : `${sumidos} favoritos não estão abertos agora`}: quem fez pode ter fechado, ou a questão não carregou.</p>}

      {filtra && (tipos.length > 2 || partes.length > 1) && (
        <div className={s.filtros}>
          {tipos.length > 2 && <Choices name='tipo' legend='O que mostrar' options={comNota(tipos)} value={tipo} onChange={v => filtrar(v, 'todas')} />}
          {partes.length > 1 && <Choices name='de' legend={tipo === 'provas' ? 'De qual banca' : 'De qual área'} options={comNota([{ value: 'todas', label: 'Todas', n: partes.reduce((a, p) => a + p.n, 0) }, ...partes])} value={parte} onChange={v => filtrar(tipo, v)} />}
        </div>
      )}

      {asProvas.length > 0 && (
        <section className={s.parte} aria-labelledby='f-provas'>
          <h2 id='f-provas'>Provas</h2>
          <ul className={poucas ? s.cartazes : s.colunas} style={{ '--n': asProvas.length, '--m': melhorGrade(asProvas.length, [4, 3]), '--d': melhorGrade(asProvas.length, [5, 6, 4]) } as CSSProperties}>
            {asProvas.map(p => {
              const b = bancaDe(p.banca)!;
              const f = feitas?.find(f => f.prova === p.id);
              const m = folhas[p.id];
              return (
                <li key={p.id} style={paint(b.quem)}>
                  <span className={s.quem}>
                    <Character id={b.quem} size='100%' follow state={m ? 'waiting' : 'idle'} />
                  </span>
                  <Link className={s.coluna} href={caminho(p.id)}>
                    <span className={s.placa}>{b.nome}</span>
                    <b>{p.ano}</b>
                    <span className={s.nome}>
                      {p.nome}
                      {p.aplicacao && <small>{p.aplicacao}</small>}
                    </span>
                    <span className={s.como}>{m ? `No meio, ${vezes(marcadas({ marcas: m }), 'marcada', 'marcadas')}` : f ? `${f.certas} de ${f.total}` : 'Ainda não fiz'}</span>
                    <Bolhas n={p.questoes} de={p.de} marcas={m} erradas={m ? undefined : f?.erradas} vazias={f?.vazias} />
                    {poucas && <span className={s.vai}>{m ? 'Continuar' : f ? 'Fazer de novo' : 'Abrir a prova'}</span>}
                  </Link>
                  <Favoritar k={chaveDe('prova', p.id)} nome={`${b.nome} ${p.ano}, ${p.nome}`} />
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {asQuestoes.length > 0 && (
        <section className={s.parte} aria-labelledby='f-questoes'>
          <h2 id='f-questoes'>Questões</h2>
          <ul className={s.linhas}>
            {asQuestoes.map(q => (
              <li key={q.id} style={paint(DA_AREA[q.area] ?? 'bruxa')}>
                <button className={s.linha} aria-haspopup='dialog' onClick={e => setAberta({ q, cartao: e.currentTarget.parentElement! })}>
                  <small>{q.sobre}</small>
                  <span>{q.texto}</span>
                  <span className={s.letras}>
                    {q.letras.map(l => (
                      <i key={l} aria-hidden='true'>
                        {l}
                      </i>
                    ))}
                    <em>Abrir</em>
                  </span>
                </button>
                <Favoritar k={chaveDe('questao', q.id)} nome={`a questão de ${q.sobre}`} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {osQuizzes.length > 0 && (
        <section className={s.parte} aria-labelledby='f-quizzes'>
          <h2 id='f-quizzes'>Quizzes</h2>
          <ul className={s.quizzes}>
            {osQuizzes.map((q, i) => {
              const quem = DOS_QUIZZES[i % DOS_QUIZZES.length];
              return (
                <li key={q.id} style={paint(quem)}>
                  <Link className={s.quiz} href={`/quizzes/${q.id}`}>
                    <strong>{q.title}</strong>
                    <span>
                      {q.subject}, {q.count} questões{q.by ? `, por ${q.by}` : ''}
                    </span>
                  </Link>
                  <span className={s.canto}>
                    <Character id={quem} size='100%' follow />
                  </span>
                  <Favoritar k={chaveDe('quiz', q.id)} nome={q.title} />
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {perto.length > 0 && (
        <section className={s.parte} aria-labelledby='f-perto'>
          <h2 id='f-perto'>{vazio ? 'Comece por uma destas' : 'Para marcar também'}</h2>
          {vazio && !conta && <p className={s.semConta}>Sem conta, a fita fica neste navegador. Quando você entrar, vai junto.</p>}
          <ul className={s.perto}>
            {perto.map(p => {
              const b = bancaDe(p.banca)!;
              return (
                <li key={p.id} style={paint(b.quem)}>
                  <Link href={caminho(p.id)}>
                    <b>
                      {b.nome} {p.ano}
                    </b>
                    <span>
                      {p.nome}, {p.aplicacao ? p.aplicacao : `${p.questoes} questões`}
                    </span>
                  </Link>
                  <Favoritar k={chaveDe('prova', p.id)} nome={`${b.nome} ${p.ano}, ${p.nome}`} jeito='linha' />
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {aberta && (
        <Crescer de={aberta.cartao} label={`Questão de ${aberta.q.sobre}`} onFechou={() => setAberta(null)}>
          <QuestaoAberta q={aberta.q} quem={DA_AREA[aberta.q.area] ?? 'bruxa'} onResponder={() => responder([aberta.q.id])} />
        </Crescer>
      )}
    </div>
  );

  return (
    <Host session={rodada.session} retry={rodada.retry} leave={rodada.leave} setup={tela}>
      {(round, run) => <PracticeRunner key={run} initial={round} onExit={rodada.leave} exitLabel='Voltar aos favoritos' />}
    </Host>
  );
}

/** The answer sheet of an exam, one bubble per question: empty, marked, right or wrong. */
function Bolhas({ n, de, marcas, erradas, vazias }: { n: number; de: number; marcas?: string; erradas?: number[]; vazias?: number[] }) {
  return (
    <span className={s.bolhas} style={{ '--cols': n % 15 ? 10 : 15 } as CSSProperties} aria-hidden='true'>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} data-e={marcas ? (marcas[i] === '.' ? undefined : 'marcada') : erradas ? (vazias?.includes(de + i) ? undefined : erradas.includes(de + i) ? 'errada' : 'certa') : undefined} />
      ))}
    </span>
  );
}
