'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { CharacterId } from '@/components/cast';
import { Favoritar } from '@/components/favoritos/Favoritar';
import { caminho, type Ficha } from '@/lib/acervo/folha';
import { ordemDaMateria } from '@/lib/acervo/plano';
import { paint } from '@/lib/client/cast';
import { abertas, marcadas, useFeitas } from '@/lib/client/folhas';
import { chaveDe } from '@/lib/favoritos';
import { Choices } from '@/components/ui/Segmented';
import { Cartao, type Andamento } from './Cartao';
import { IrParaAno } from './IrParaAno';
import s from './catalogo.module.css';

/** "1ª série, 1º dia" and "Ensino Médio, Matemática" belong to a part of the board's list. */
const parteDe = (p: Ficha) => /^(\dª série|Ensino [^,]+), (.+)$/.exec(p.nome) ?? [p.nome, '', p.nome];

/** Subjects with a booklet of their own in three years or more. */
const materiasDe = (provas: Ficha[]) => [...new Set(provas.filter(p => !parteDe(p)[1]).map(p => p.nome))].filter(n => provas.filter(p => p.nome === n && p.blocos.length === 1).length > 2).sort();
const TODAS = 'todas';

/** From here on, scrolling to an old year is a chore. */
const MUITOS = 6;

/** The exams of one board. Where a year has more than one, the year is the card and the exams are its lines. */
export function ListaDaBanca({
  provas,
  sigla,
  quem,
}: {
  provas: Ficha[];
  sigla: string;
  quem: CharacterId;
}) {
  const feitas = useFeitas();
  const [materia, setMateria] = useState(TODAS);
  const [meio, setMeio] = useState<Record<string, number>>({});
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- storage is only readable after mount
    setMeio(
      Object.fromEntries(
        Object.values(abertas()).map(x => [x.prova, marcadas(x)])
      )
    );
  }, []);
  const de = (id: string): Andamento => {
    if (id in meio) return { marcadas: meio[id] };
    const f = feitas?.find(f => f.prova === id);
    return f ? { certas: f.certas, total: f.total } : null;
  };
  const materias = materiasDe(provas);
  const escolhidas = materia === TODAS ? provas : provas.filter(p => p.nome === materia);
  const partes = [...new Set(escolhidas.map(p => parteDe(p)[1]))].sort();
  return partes.map((parte, i) => {
    const prefixo = i ? `ano${i + 1}` : 'ano';
    const lista = escolhidas.filter(p => parteDe(p)[1] === parte);
    const anos = [...new Set(lista.map(p => p.ano))];
    return (
      <section key={parte} className={s.anos} style={paint(quem)}>
        <h2>{parte || (materia === TODAS ? 'Todas as provas' : materia)}</h2>
        {i === 0 && materias.length > 1 && (
          <div className={s.materias}>
            <Choices name='materia' legend='Matéria' options={[{ value: TODAS, label: 'Todas' }, ...materias.map(m => ({ value: m, label: m }))]} value={materia} onChange={setMateria} />
            {materia !== TODAS && <p className='muted'>Só os cadernos separados. Nos outros anos, {materia} vem dentro da prova inteira.</p>}
          </div>
        )}
        {anos.length >= MUITOS && <IrParaAno anos={anos} prefixo={prefixo} nome={parte ? `Ir para o ano, ${parte}` : 'Ir para o ano'} />}
        {anos.length > lista.length * 0.8 ? (
          <ul className={s.grade}>
            {lista.map((p, n) => (
              <li key={p.id} id={lista[n - 1]?.ano === p.ano ? undefined : `${prefixo}-${p.ano}`}>
                <Cartao p={p} andamento={de(p.id)} />
              </li>
            ))}
          </ul>
        ) : (
          <ul className={s.porAno}>
            {anos.map(ano => (
              <li key={ano} id={`${prefixo}-${ano}`}>
                <h3>{ano}</h3>
                <ul>
                  {lista
                    .filter(p => p.ano === ano)
                    .sort(
                      (a, b) =>
                        (a.aplicacao ?? '').localeCompare(b.aplicacao ?? '') ||
                        ordemDaMateria(a) - ordemDaMateria(b) ||
                        a.nome.localeCompare(b.nome)
                    )
                    .map(p => {
                      const a = de(p.id);
                      const nome = parteDe(p)[2];
                      return (
                        <li key={p.id}>
                          <Link href={caminho(p.id)}>
                            <i
                              data-e={
                                !a ? 'nova' : 'certas' in a ? 'feita' : 'meio'
                              }
                              aria-hidden='true'
                            />
                            <span>
                              {nome}
                              {(p.aplicacao || p.blocos.length > 1) && (
                                <small>
                                  {p.aplicacao ??
                                    p.blocos.map(b => b.nome).join(', ')}
                                </small>
                              )}
                            </span>
                            <em>
                              {!a
                                ? `${p.questoes} questões`
                                : 'certas' in a
                                  ? `${a.certas} de ${a.total}`
                                  : `${a.marcadas} marcadas`}
                            </em>
                          </Link>
                          <Favoritar
                            k={chaveDe('prova', p.id)}
                            nome={`${sigla} ${ano}, ${p.nome}${p.aplicacao ? `, ${p.aplicacao}` : ''}`}
                            jeito='linha'
                          />
                        </li>
                      );
                    })}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  });
}
