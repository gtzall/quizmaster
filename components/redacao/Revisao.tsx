'use client';

import { useRef, useState } from 'react';
import type { useRedacao } from '@/lib/client/redacoes';
import { calm } from '@/lib/client/motion';
import { CARTILHA, COMPETENCIAS, naCartilha, ZEROS } from '@/lib/redacao/criterios';
import { NIVEIS, poucas, pontos, quantasLinhas, zeros } from '@/lib/redacao/regras';
import type { Redacao, Tema } from '@/lib/redacao/tipos';
import { Leitura } from './Leitura';
import s from './revisao.module.css';

/** The student reads the essay again as whoever corrects it, one competency at a time. */
export function Revisao({ redacao: r, tema, mudar, onVoltar, onPronta }: { redacao: Redacao; tema: Tema; mudar: ReturnType<typeof useRedacao>['mudar']; onVoltar: () => void; onPronta: () => void }) {
  // 0 is what can make it a zero; then the five.
  const [passo, setPasso] = useState(() => {
    const i = r.notas.findIndex(n => n === null);
    return i <= 0 ? 0 : i + 1;
  });
  const [lente, setLente] = useState(true);
  const titulo = useRef<HTMLHeadingElement>(null);
  const c = passo ? COMPETENCIAS[passo - 1] : null;
  const naTela = r.modo === 'tela';
  const n = quantasLinhas(r);
  const valem = pontos(r);
  const falta = r.notas.filter(n => n === null).length;

  const ir = (i: number) => {
    setPasso(i);
    requestAnimationFrame(() => {
      titulo.current?.focus({ preventScroll: true });
      titulo.current?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'instant' : 'smooth' });
    });
  };
  const alternar = (id: string) => mudar(r => ({ sim: r.sim.includes(id) ? r.sim.filter(x => x !== id) : [...r.sim, id] }));
  const pronto = (i: number) => (i ? r.notas[i - 1] !== null : passo > 0 || r.notas.some(n => n !== null));

  return (
    <div className={s.revisao}>
      <div className={s.lado}>
        <Leitura redacao={r} lente={c && naTela && lente ? c.lente : null} tema={tema.tema} />
      </div>

      <div className={s.painel}>
        <nav className={s.passos} aria-label='Partes da revisão'>
          {['Zero', ...COMPETENCIAS.map(c => c.numero)].map((nome, i) => (
            <button key={nome} aria-current={passo === i ? 'step' : undefined} data-feito={pronto(i)} aria-label={i ? `Competência ${nome}, ${COMPETENCIAS[i - 1].nome}${r.notas[i - 1] === null ? '' : `, ${valem[i - 1]} pontos`}` : 'O que zera a redação'} onClick={() => ir(i)}>
              {nome}
              {i > 0 && valem[i - 1] !== null && <small aria-hidden='true'>{valem[i - 1]}</small>}
            </button>
          ))}
        </nav>

        {!c && (
          <section className={s.parte} aria-labelledby='parte'>
            <h2 id='parte' ref={titulo} tabIndex={-1}>
              Antes da nota, o que zera
            </h2>
            <p className={s.oque}>Marque só o que for verdade. Um deles já basta para a redação inteira levar zero.</p>
            <ul className={s.perguntas}>
              {ZEROS.map(z =>
                z.id === 'z-linhas' ? (
                  <li key={z.id} className={s.contadas} data-sim={poucas(r)}>
                    {n === null ? (
                      <label>
                        Quantas linhas você escreveu no papel?
                        <input className='input' type='number' inputMode='numeric' min={0} max={60} onBlur={e => e.target.value && mudar({ linhasNoPapel: Math.min(60, Math.max(0, Math.round(Number(e.target.value)) || 0)) })} />
                      </label>
                    ) : (
                      <>
                        <strong>{poucas(r) ? z.texto : `${n} ${n === 1 ? 'linha' : 'linhas'}${naTela ? ', pela estimativa' : ''}.`}</strong> {poucas(r) ? `Aqui são ${n}${naTela ? ', pela estimativa' : ''}.` : 'O zero é até 7. Linha copiada dos textos da prova não conta.'}
                      </>
                    )}
                  </li>
                ) : z.id === 'z-letra' && naTela ? null : (
                  <li key={z.id}>
                    <Marca id={z.id} texto={z.texto} on={r.sim.includes(z.id)} mudar={alternar} contra />
                  </li>
                )
              )}
            </ul>
            {zeros(r).length > 0 && <p className={s.zera}>Do jeito que está, seria zero. Dá para continuar a revisão e ver o que melhorar.</p>}
            <p className={s.fonte}>
              <a href={naCartilha(7)} target='_blank' rel='noreferrer'>
                Lista completa na Cartilha do INEP, página 7
              </a>
            </p>
            <button className='btn wide' onClick={() => ir(1)}>
              Ir para a competência I
            </button>
          </section>
        )}

        {c && (
          <section key={c.numero} className={s.parte} aria-labelledby='parte'>
            <h2 id='parte' ref={titulo} tabIndex={-1}>
              <small>Competência {c.numero}</small> {c.nome}
            </h2>
            <p className={s.oque}>{c.oque}</p>
            {naTela && (
              <p className={s.destaque}>
                {lente && `${c.destaque} `}
                <button className='link' aria-pressed={lente} onClick={() => setLente(!lente)}>
                  {lente ? 'Tirar o destaque' : 'Mostrar onde olhar'}
                </button>
              </p>
            )}
            <ul className={s.perguntas} aria-label='Marque o que é verdade no seu texto'>
              {c.perguntas.map(q => (
                <li key={q.id}>
                  <Marca id={q.id} texto={q.texto} on={r.sim.includes(q.id)} mudar={alternar} contra={q.contra} />
                </li>
              ))}
            </ul>
            <fieldset className={s.niveis}>
              <legend>Que nota você daria?</legend>
              {NIVEIS.map((v, i) => (
                <label key={v} data-on={r.notas[passo - 1] === v}>
                  <input type='radio' name={`nota-${c.numero}`} checked={r.notas[passo - 1] === v} onChange={() => mudar(r => ({ notas: r.notas.map((n, j) => (j === passo - 1 ? v : n)) }))} />
                  <b>{v}</b>
                  <span>{c.niveis[i]}</span>
                </label>
              ))}
            </fieldset>
            {valem[passo - 1] !== r.notas[passo - 1] && (
              <p className={s.zera}>
                {passo === 5 && r.sim.includes('c5-direitos') ? 'Proposta contra os direitos humanos leva zero nesta competência.' : `Quem tangencia o tema fica com até 40 pontos nas competências II, III e V. Aqui conta ${valem[passo - 1]}.`}
              </p>
            )}
            <p className={s.fonte}>
              <a href={naCartilha(c.pagina)} target='_blank' rel='noreferrer'>
                {CARTILHA.nome}, página {c.pagina}
              </a>
              . Resumo nosso.
            </p>
            {passo < 5 ? (
              <button className='btn wide' disabled={r.notas[passo - 1] === null} onClick={() => ir(passo + 1)}>
                Ir para a competência {COMPETENCIAS[passo].numero}
              </button>
            ) : (
              <button className='btn wide' disabled={falta > 0} onClick={onPronta}>
                {falta ? `${falta === 1 ? 'Falta uma nota' : `Faltam ${falta} notas`}` : 'Ver o resultado'}
              </button>
            )}
          </section>
        )}
        <button className={`link ${s.voltar}`} onClick={onVoltar}>
          Voltar a escrever
        </button>
      </div>
    </div>
  );
}

function Marca({ id, texto, on, mudar, contra }: { id: string; texto: string; on: boolean; mudar: (id: string) => void; contra?: boolean }) {
  return (
    <label className={s.marca} data-on={on} data-contra={contra}>
      <input type='checkbox' checked={on} onChange={() => mudar(id)} />
      <i aria-hidden='true'>
        <svg viewBox='0 0 20 20'>
          <path d='M4 10.500 8.300 15 16 5.500' />
        </svg>
      </i>
      <span>{texto}</span>
    </label>
  );
}
