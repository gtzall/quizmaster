'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Character, type CharacterId } from '@/components/cast';
import type { Ficha } from '@/lib/acervo/folha';
import { paint } from '@/lib/client/cast';
import { abertas, marcadas, useFeitas } from '@/lib/client/folhas';
import { textoDeBusca } from '@/lib/acervo/busca';
import { search } from '@/lib/search';
import { Cartao, type Andamento } from './Cartao';
import s from './catalogo.module.css';
import { vezes } from './texto';

export interface Estante {
  id: string;
  nome: string;
  inteiro: string;
  quem: CharacterId;
}

const FILTROS = ['q', 'banca', 'ano', 'jeito', 'situacao'] as const;
type Filtro = Record<(typeof FILTROS)[number], string>;
const VAZIO: Filtro = { q: '', banca: '', ano: '', jeito: '', situacao: '' };
const JEITO: Record<string, string> = {
  tela: 'Questões na tela',
  caderno: 'Só no caderno',
};
const SITUACAO: Record<string, string> = {
  nova: 'Ainda não fiz',
  meio: 'No meio',
  feita: 'Feitas',
};
const PASSO = 24;

/** The shelves. The address keeps the search and the filters, so a list can be sent to someone. */
export function ProvasClient({
  provas,
  estantes,
}: {
  provas: Ficha[];
  estantes: Estante[];
}) {
  const [f, setF] = useState(VAZIO);
  const [meio, setMeio] = useState<Record<string, number>>({});
  const [mostra, setMostra] = useState(PASSO);
  const feitas = useFeitas();

  useEffect(() => {
    const ler = () => {
      const p = new URLSearchParams(window.location.search);
      setF(Object.fromEntries(FILTROS.map(k => [k, p.get(k) ?? ''])) as Filtro);
    };
    ler();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- storage is only readable after mount
    setMeio(
      Object.fromEntries(
        Object.values(abertas()).map(x => [x.prova, marcadas(x)])
      )
    );
    window.addEventListener('popstate', ler);
    return () => window.removeEventListener('popstate', ler);
  }, []);

  const por = (novo: Partial<Filtro>) => {
    const g = { ...f, ...novo };
    setF(g);
    setMostra(PASSO);
    const p = new URLSearchParams(Object.entries(g).filter(([, v]) => v));
    window.history.replaceState(
      null,
      '',
      p.size ? `?${p}` : window.location.pathname
    );
  };

  const nome = useMemo(
    () => Object.fromEntries(estantes.map(e => [e.id, e])),
    [estantes]
  );
  const textos = useMemo(() => provas.map(textoDeBusca), [provas]);
  const ditas = useMemo(() => {
    const tem = search(textos, f.q);
    return new Set(provas.filter((_, i) => tem[i]).map(p => p.id));
  }, [f.q, provas, textos]);
  const andamento = useMemo(() => {
    const m = new Map<string, Andamento>();
    for (const x of [...(feitas ?? [])].reverse())
      m.set(x.prova, { certas: x.certas, total: x.total });
    for (const [id, n] of Object.entries(meio)) m.set(id, { marcadas: n });
    return m;
  }, [feitas, meio]);

  const passa = (p: Ficha, g: Filtro) => {
    const a = andamento.get(p.id);
    const sit = !a ? 'nova' : 'certas' in a ? 'feita' : 'meio';
    return (
      (!g.banca || p.banca === g.banca) &&
      (!g.ano || String(p.ano) === g.ano) &&
      (!g.jeito || (g.jeito === 'tela') === p.aqui) &&
      (!g.situacao || sit === g.situacao) &&
      ditas.has(p.id)
    );
  };
  // Each option says how many are left if it is chosen.
  const quantas = (k: keyof Filtro, v: string) =>
    provas.filter(p => passa(p, { ...f, [k]: v })).length;
  const filtrando = FILTROS.some(k => f[k].trim());
  const achadas = filtrando
    ? provas.filter(p => passa(p, f)).sort((a, b) => b.ano - a.ano)
    : [];
  const anos = [...new Set(provas.map(p => p.ano))].sort((a, b) => b - a);
  const escolher = (
    k: Exclude<keyof Filtro, 'q'>,
    rotulo: string,
    todas: string,
    opcoes: [string, string][]
  ) => (
    <label className={s.filtro} data-on={!!f[k]}>
      <span className='sr-only'>{rotulo}</span>
      <span aria-hidden='true'>
        {opcoes.find(([v]) => v === f[k])?.[1] ?? todas}
      </span>
      <select value={f[k]} onChange={e => por({ [k]: e.target.value })}>
        <option value=''>{todas}</option>
        {opcoes.map(([v, l]) => {
          const n = quantas(k, v);
          return (
            <option key={v} value={v} disabled={!n && f[k] !== v}>
              {l} ({n})
            </option>
          );
        })}
      </select>
    </label>
  );

  return (
    <>
      <search className={s.busca}>
        <input
          className='input'
          type='search'
          value={f.q}
          onChange={e => por({ q: e.target.value })}
          placeholder='Fuvest 2024, ITA física, ENEM dia 2'
          aria-label='Buscar uma prova'
        />
        <div className={s.filtros}>
          {escolher(
            'banca',
            'Banca',
            'Banca',
            estantes.map(e => [e.id, e.nome])
          )}
          {escolher(
            'ano',
            'Ano',
            'Ano',
            anos.map(a => [String(a), String(a)])
          )}
          {escolher('jeito', 'Jeito de fazer', 'Jeito', Object.entries(JEITO))}
          {escolher(
            'situacao',
            'Situação',
            'Situação',
            Object.entries(SITUACAO)
          )}
        </div>
      </search>

      {filtrando ? (
        <section className={s.achadas} aria-labelledby='achadas'>
          <div className={s.conta}>
            <h2 id='achadas' role='status'>
              {achadas.length
                ? vezes(achadas.length, 'prova', 'provas')
                : 'Nenhuma prova assim.'}
            </h2>
            <button className='link' onClick={() => por(VAZIO)}>
              Limpar
            </button>
          </div>
          {!achadas.length && (
            <p className='muted'>
              Tente só o nome da banca e o ano. Unesp ainda não entrou: não
              achamos os gabaritos dela em página oficial que abra direto.
            </p>
          )}
          <ul className={s.grade}>
            {achadas.slice(0, mostra).map(p => (
              <li key={p.id} style={paint(nome[p.banca].quem)}>
                <Cartao
                  p={p}
                  sigla={nome[p.banca].nome}
                  andamento={andamento.get(p.id)}
                />
              </li>
            ))}
          </ul>
          {achadas.length > mostra && (
            <button
              className={`btn soft ${s.mais}`}
              onClick={() => setMostra(mostra + PASSO)}
            >
              Mostrar mais
            </button>
          )}
        </section>
      ) : (
        <>
          {estantes.map(e => {
            const dela = provas.filter(p => p.banca === e.id);
            // Whatever was left halfway comes first on its shelf.
            const ultimas = [
              ...dela.filter(p => p.id in meio),
              ...dela.filter(p => !(p.id in meio)),
            ].slice(0, 8);
            const anosDela = dela.map(p => p.ano);
            return (
              <section
                key={e.id}
                className={s.estante}
                style={paint(e.quem)}
                aria-labelledby={`b-${e.id}`}
              >
                <Link className={s.dona} href={`/provas/${e.id}`}>
                  <span className={s.quem}>
                    <Character id={e.quem} size='100%' follow />
                  </span>
                  <span className={s.placa}>
                    <h2 id={`b-${e.id}`}>{e.nome}</h2>
                    <small>
                      {dela.length} provas, de {Math.min(...anosDela)} a{' '}
                      {Math.max(...anosDela)}
                    </small>
                  </span>
                </Link>
                <ul
                  className={s.fila}
                  tabIndex={0}
                  aria-label={`Provas mais novas, ${e.nome}`}
                >
                  {ultimas.map(p => (
                    <li key={p.id}>
                      <Cartao p={p} andamento={andamento.get(p.id)} />
                    </li>
                  ))}
                  <li>
                    <Link className={s.todas} href={`/provas/${e.id}`}>
                      Ver as {dela.length}
                    </Link>
                  </li>
                </ul>
              </section>
            );
          })}
        </>
      )}
    </>
  );
}
