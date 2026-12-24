'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Character } from '@/components/cast';
import { Choices } from '@/components/ui/Segmented';
import type { Ficha } from '@/lib/acervo/folha';
import { cumpridas, diaDe, errosPorMateria, maisDias, METAS, montar, semanaDe, type Rodada, type Semana } from '@/lib/acervo/plano';
import { readLocalHistory, useAccount } from '@/lib/client/account';
import { api } from '@/lib/client/api';
import { paint } from '@/lib/client/cast';
import { useFeitas } from '@/lib/client/folhas';
import { computeStats, type Stats } from '@/lib/game/stats';
import s from './plano.module.css';
import { vezes } from './texto';

const PRAZOS = [
  { value: '5', label: '5 semanas', note: 'reta final' },
  { value: '13', label: '13 semanas', note: '90 dias' },
  { value: '26', label: '26 semanas', note: 'meio ano' },
];
const GUARDADO = 'qm.plano.v1';
const ehDia = (d: string | null | undefined): d is string => !!d && /^20\d\d-[01]\d-[0-3]\d$/.test(d) && !Number.isNaN(Date.parse(d));

const data = (dia: string, o: Intl.DateTimeFormatOptions) => new Date(`${dia}T12:00:00Z`).toLocaleDateString('pt-BR', { ...o, timeZone: 'UTC' });
const mesDe = (dia: string) => data(dia, { month: 'long' });
/** "28 de dezembro a 3 de janeiro", "4 a 10 de janeiro" */
function dias(de: string) {
  const ate = maisDias(de, 6);
  const fim = data(ate, { day: 'numeric', month: 'long' });
  return `${mesDe(de) === mesDe(ate) ? Number(de.slice(8)) : data(de, { day: 'numeric', month: 'long' })} a ${fim}`;
}

export function PlanoClient({ provas }: { provas: Ficha[] }) {
  const [id, setId] = useState('enem');
  const [prazo, setPrazo] = useState('13');
  /** The day it began. Null while it is only being looked at. */
  const [desde, setDesde] = useState<string | null>(null);
  /** Known only in the browser: the server is in another time zone. */
  const [hoje, setHoje] = useState<string | null>(null);
  const feitas = useFeitas();
  const { user, ready } = useAccount();
  const [porArea, setPorArea] = useState<Stats['byArea']>();
  const [rodadas, setRodadas] = useState<Rodada[]>([]);
  const agoraRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!ready) return;
    const com = (l: Rodada[], areas: Stats['byArea']) => {
      setRodadas(l);
      setPorArea(areas);
    };
    if (!user) {
      const l = readLocalHistory();
       
      com(l, computeStats(l).byArea);
    } else
      void api<{ stats: Stats; attempts: Rodada[] }>('/api/progress').then(
        d => com(d.attempts, d.stats.byArea),
        () => undefined
      );
  }, [ready, user]);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    let g: { meta?: string; semanas?: string; desde?: string } = {};
    try {
      g = (JSON.parse(localStorage.getItem(GUARDADO) ?? 'null') as typeof g | null) ?? {};
    } catch {
      // Storage blocked: the address still says everything.
    }
    // An address with a goal says it all; without one, the plan that is going on.
    const de = p.has('meta') ? { meta: p.get('meta'), semanas: p.get('semanas'), desde: p.get('desde') ?? (g.meta === p.get('meta') && g.semanas === p.get('semanas') ? g.desde : null) } : g;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable after mount
    setHoje(diaDe(new Date()));
    if (METAS.some(x => x.id === de.meta)) setId(de.meta!);
    if (PRAZOS.some(x => x.value === de.semanas)) setPrazo(de.semanas!);
    if (ehDia(de.desde)) setDesde(de.desde);
  }, []);
  const por = (m: string, n: string, d: string | null) => {
    setId(m);
    setPrazo(n);
    setDesde(d);
    window.history.replaceState(null, '', `?meta=${m}&semanas=${n}${d ? `&desde=${d}` : ''}`);
    try {
      if (d) localStorage.setItem(GUARDADO, JSON.stringify({ meta: m, semanas: n, desde: d }));
      else localStorage.removeItem(GUARDADO);
    } catch {
      // Storage blocked: the address keeps it.
    }
  };

  const meta = METAS.find(m => m.id === id)!;
  const erros = useMemo(() => errosPorMateria(feitas ?? [], provas, porArea), [feitas, porArea, provas]);
  const semanas = useMemo(() => montar(meta, Number(prazo), provas, erros), [erros, meta, prazo, provas]);
  const prontas = useMemo(() => new Set(feitas?.map(f => f.prova)), [feitas]);
  const feito = useMemo(() => cumpridas(semanas, desde, prontas, rodadas), [desde, prontas, rodadas, semanas]);

  const inicio = desde ?? hoje;
  const cru = desde && hoje ? semanaDe(desde, hoje) : 0;
  const agora = Math.max(0, Math.min(semanas.length - 1, cru));
  const acabou = cru >= semanas.length;
  const dasProvas = semanas.flatMap((x, i) => x.tarefas.map((t, k) => ({ t, i, ok: feito[i][k] }))).filter(x => x.t.prova);
  const feitasDoPlano = dasProvas.filter(x => x.ok).length;
  const atrasadas = dasProvas.filter(x => !x.ok && x.i < (acabou ? semanas.length : agora));
  const atual = semanas[agora];
  const falta = atual.tarefas.findIndex((_, k) => !feito[agora][k]);
  const de = (i: number) => (inicio ? maisDias(inicio, 7 * i) : null);
  const titulo = `${meta.nome} em ${prazo === '13' ? '90 dias' : `${prazo} semanas`}`;
  /** The week with the oldest exam left behind becomes this one. */
  const empurrar = () => {
    por(id, prazo, maisDias(hoje!, -7 * atrasadas[0].i));
    agoraRef.current?.scrollIntoView({ block: 'nearest' });
  };

  const linha = (x: Semana, i: number) => {
    const ok = feito[i].filter(Boolean).length;
    const prova = x.tarefas.find(t => t.prova);
    const mes = de(i) && (i === 0 || mesDe(de(i)!) !== mesDe(de(i - 1)!)) ? mesDe(de(i)!) : null;
    return (
      <li key={x.n} data-quando={i < agora || acabou ? 'antes' : i === agora ? 'agora' : 'depois'} aria-current={i === agora && !acabou ? 'step' : undefined}>
        {mes && <p className={s.mes}>{mes}</p>}
        <span className={s.no} aria-hidden='true'>
          {feito[i].map((f, k) => (
            <i key={k} data-f={f} />
          ))}
        </span>
        <div className={s.semana}>
          <h3>
            Semana {x.n}
            {de(i) && <small>{dias(de(i)!)}</small>}
          </h3>
          <ul>
            {[...x.tarefas].sort((a, b) => Number(!!b.prova) - Number(!!a.prova)).map(t => (
              <li key={t.texto} data-prova={!!t.prova}>
                <Link href={t.href}>{t.texto}</Link>
                {feito[i][x.tarefas.indexOf(t)] && <small>Feita</small>}
              </li>
            ))}
          </ul>
          <span className='sr-only'>
            {ok} de {x.tarefas.length} {prova || ok !== 1 ? 'feitas' : 'feita'}
          </span>
        </div>
      </li>
    );
  };

  const escolhas = (
    <div className={s.escolhas}>
        <Choices name='meta' legend='Qual é a meta' options={METAS.map(m => ({ value: m.id, label: m.nome }))} value={id} onChange={v => por(v, prazo, null)} />
        <Choices name='prazo' legend='Quanto tempo você tem' options={PRAZOS} value={prazo} onChange={v => por(id, v, null)} />
      </div>
  );

  return (
    <div style={paint(meta.quem)}>
      {/* Once it is going, the plan comes first and the choice waits at the end. */}
      {!desde && escolhas}

      <section className={s.capa} aria-labelledby='plano'>
        <div className={s.dizer}>
          <h2 id='plano'>{titulo}</h2>
          <p>{meta.linha}</p>
          <p role='status'>
            {feitasDoPlano} de {dasProvas.length} {dasProvas.length === 1 ? 'prova feita' : 'provas feitas'}
          </p>
        </div>
        {/* Time from left to right: a column is a week and a bubble is a task. Whoever goes with you stands on this week. */}
        <div className={s.tempo} style={{ '--n': semanas.length, '--i': agora } as CSSProperties} aria-hidden='true'>
          <div className={s.fila}>
            {semanas.map((x, i) => (
              <span key={x.n} data-quando={i < agora ? 'antes' : i === agora ? 'agora' : 'depois'}>
                {feito[i].map((f, k) => (
                  <i key={k} data-f={f} />
                ))}
              </span>
            ))}
            <span className={s.quem}>
              <Character id={meta.quem} size='100%' follow state={acabou ? 'winner' : falta < 0 ? 'right' : 'idle'} />
            </span>
          </div>
          <div className={s.pontas}>
            <span>{inicio ? data(inicio, { day: 'numeric', month: 'short' }).replace('.', '') : ''}</span>
            <span>{inicio ? data(maisDias(inicio, 7 * semanas.length - 1), { day: 'numeric', month: 'short' }).replace('.', '') : ''}</span>
          </div>
        </div>
      </section>

      <div className={s.meio}>
        <section ref={agoraRef} className={`card ${s.agora}`} aria-labelledby='agora'>
          <h2 id='agora'>{acabou ? 'O plano chegou ao fim.' : !desde ? 'A primeira semana' : cru < 0 ? 'Começa em breve' : `Agora, semana ${atual.n} de ${semanas.length}`}</h2>
          <p className='muted'>{acabou ? `Foram ${feitasDoPlano} de ${dasProvas.length} provas. O que ficou continua na lista abaixo.` : de(agora) ? `De ${dias(de(agora)!)}.` : 'Três coisas por semana.'}</p>
          {!acabou && (
            <ol className={s.tarefas}>
              {atual.tarefas.map((t, k) => (
                <li key={t.texto} data-f={feito[agora][k]}>
                  <Link href={t.href}>
                    <i aria-hidden='true' />
                    <span>{t.texto}</span>
                    {feito[agora][k] && <small>Feita</small>}
                  </Link>
                </li>
              ))}
            </ol>
          )}
          {atrasadas.length > 0 && desde && !acabou && (
            <p className='note'>
              {atrasadas.length === 1 ? 'Uma prova ficou' : `${atrasadas.length} provas ficaram`} para trás. Acontece.{' '}
              <button className='link' onClick={empurrar}>
                Trazer o plano para cá
              </button>
            </p>
          )}
          <div className={s.acoes}>
            {!desde || acabou ? (
              <button className='btn' disabled={!hoje} onClick={() => por(id, prazo, hoje)}>
                {acabou ? 'Recomeçar hoje' : 'Começar hoje'}
              </button>
            ) : falta >= 0 ? (
              <Link className='btn' href={atual.tarefas[falta].href}>
                {atual.tarefas[falta].prova ? 'Fazer a prova da semana' : atual.tarefas[falta].revisao ? 'Refazer as erradas' : 'Fazer as dez questões'}
              </Link>
            ) : (
              <p className={s.pronta}>Semana completa. Até a próxima.</p>
            )}
            {desde && !acabou && (
              <button className='link' onClick={() => por(id, prazo, null)}>
                Parar o plano
              </button>
            )}
          </div>
        </section>
        <section className={`card ${s.erros}`} aria-labelledby='erros'>
          <h2 id='erros'>{erros[0]?.erros ? `${erros[0].nome} vem primeiro.` : 'O plano muda com os seus resultados.'}</h2>
          <p>
            {erros[0]?.erros
              ? 'A ordem segue o que você marcou errado. O que ficou em branco não conta como erro.'
              : 'Entregue uma prova ou faça dez questões. A matéria em que você mais errar passa para a frente e volta mais vezes.'}
          </p>
          {!!erros[0]?.erros && (
            <ul>
              {erros.slice(0, 5).map(e => (
                <li key={e.nome}>
                  <span>{e.nome}</span>
                  <strong>
                    {vezes(e.erros, 'erro', 'erros')} em {e.total}
                  </strong>
                  <i style={{ '--v': e.erros / e.total } as CSSProperties} aria-hidden='true' />
                  {e.brancos > 0 && <small>{vezes(e.brancos, 'ficou', 'ficaram')} em branco</small>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className={s.caminho} aria-labelledby='caminho'>
        <h2 id='caminho'>Semana a semana</h2>
        <ol>{semanas.map(linha)}</ol>
      </section>
      {desde && (
        <section className={s.trocar} aria-labelledby='trocar'>
          <h2 id='trocar'>Mudar de plano</h2>
          {escolhas}
        </section>
      )}
      <p className={s.aviso}>
        É um jeito de organizar o estudo, não uma promessa de vaga. As dez questões de cada semana são do ENEM e servem de base. O treino e a revisão contam quando são feitos na semana deles, e a prova conta sempre. O link desta página guarda a sua meta.
      </p>
    </div>
  );
}
