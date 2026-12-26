'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { focar } from '@/components/quiz/Cartao';
import { Choices } from '@/components/ui/Segmented';
import { Sheet } from '@/components/ui/Sheet';
import { messageOf } from '@/lib/client/api';
import { useGo } from '@/lib/client/going';
import { useAccount } from '@/lib/client/account';
import { apagarRedacao, criar, useRedacao } from '@/lib/client/redacoes';
import { COMPETENCIAS } from '@/lib/redacao/criterios';
import { comparar, destacar, pontos, proximo, quantasLinhas, total, zeroNaII, zeros } from '@/lib/redacao/regras';
import { nomeDoTema } from '@/lib/redacao/temas';
import type { Redacao, Tema } from '@/lib/redacao/tipos';
import { Quadradinho } from './Caneta';
import { Leitura } from './Leitura';
import s from './pronta.module.css';

export const linkDa = (id: string) => `/redacao/folha?id=${id}`;
const dia = (ms: number) => new Date(ms).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });

/** Asks before erasing, because it does not come back. */
export function Apagar({ onApagar, className = 'link' }: { onApagar: () => Promise<void>; className?: string }) {
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  return (
    <>
      <button className={className} onClick={() => setAberto(true)}>
        Apagar
      </button>
      <Sheet open={aberto} onClose={() => setAberto(false)} label='Apagar a redação'>
        <h2 style={{ fontSize: 28, paddingRight: 48 }}>Apagar esta redação?</h2>
        <p style={{ margin: '10px 0 20px' }}>Some o texto, o plano e a revisão, neste aparelho e na conta. Não dá para desfazer.</p>
        {erro && (
          <p className='error' role='alert' style={{ marginBottom: 12 }}>
            {erro}
          </p>
        )}
        <div className='stack'>
          <button
            className='btn danger wide'
            onClick={() =>
              void onApagar().then(
                () => setAberto(false),
                e => setErro(messageOf(e))
              )
            }
          >
            Apagar para sempre
          </button>
          <button className='btn soft wide' onClick={() => setAberto(false)}>
            Ficar com ela
          </button>
        </div>
      </Sheet>
    </>
  );
}

export function Pronta({ redacao: r, tema, onRever }: { redacao: Redacao; tema: Tema; onRever: () => void }) {
  const ir = useGo();
  const uid = useAccount().user?.id ?? null;
  const antes = useRedacao(r.de).redacao ?? null;
  const [copiado, setCopiado] = useState<string | null>(null);
  const p = pontos(r);
  const pAntes = antes?.estado === 'feita' ? pontos(antes) : null;
  const t = total(r) ?? 0;
  const zero = zeros(r);
  const foraDoTema = zeroNaII(r);
  const treinar = proximo(r);
  const n = quantasLinhas(r);

  const reescrever = () => ir(linkDa(criar({ tema: r.tema, modo: r.modo, plano: r.plano, texto: r.texto, letra: r.letra, de: r.id }, uid)));
  const copiar = () =>
    navigator.clipboard.writeText(`${tema.tema}\n\n${r.texto}`).then(
      () => setCopiado('Texto copiado'),
      () => setCopiado('O navegador não deixou copiar')
    );

  return (
    <div className={s.pronta}>
      <section className={s.nota} aria-labelledby='nota'>
        <h1 id='nota' ref={focar} tabIndex={-1}>
          <b>{t}</b>
          <span> de 1000, na sua avaliação</span>
        </h1>
        <p className={s.sua}>Quem deu esta nota foi você. Ela não é do INEP, não entra nos acertos da prova e não vale pontos no ranking.</p>
        {(zero.length > 0 || foraDoTema) && (
          <div className={s.zera}>
            <strong>Zerou porque:</strong>
            <ul>
              {zero.map(z => (
                <li key={z.id}>{z.texto}</li>
              ))}
              {foraDoTema && <li>Você marcou nível 0 em {COMPETENCIAS[1].nome}, e isso zera a redação inteira.</li>}
            </ul>
          </div>
        )}
        <ol className={s.barras}>
          {COMPETENCIAS.map((c, i) => (
            <li key={c.numero} style={{ '--v': (p[i] ?? 0) / 200, '--a': (pAntes?.[i] ?? 0) / 200 } as React.CSSProperties}>
              <span>{c.nome}</span>
              <i aria-hidden='true' data-antes={!!pAntes} />
              <strong>
                {p[i] ?? 0}
                {pAntes && pAntes[i] !== null && pAntes[i] !== p[i] && <small> antes {pAntes[i]}</small>}
              </strong>
            </li>
          ))}
        </ol>
        <p className={s.fatos}>
          {nomeDoTema(tema)}, {dia(r.criada)}
          {n !== null && `, ${n} ${n === 1 ? 'linha' : 'linhas'}${r.modo === 'tela' ? ' pela estimativa' : ''}`}
          {r.ms >= 60_000 && `, ${Math.round(r.ms / 60_000)} min escrevendo`}.
        </p>
      </section>

      <section className={s.treinar} aria-labelledby='treinar'>
        {treinar ? (
          <>
            <h2 id='treinar'>Próximo treino: {treinar.competencia.nome.toLowerCase()}.</h2>
            <ul>
              {(treinar.faltou.length ? treinar.faltou : treinar.competencia.perguntas.filter(q => !q.contra)).slice(0, 3).map(q => (
                <li key={q.id}>{q.treino}</li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <h2 id='treinar'>Nota cheia em tudo?</h2>
            <p>Mostre para um professor. Quem lê de fora acha o que a gente não vê mais.</p>
          </>
        )}
        <div className={s.acoes}>
          <button className='btn' onClick={reescrever}>
            Reescrever esta
          </button>
          <Link className='btn soft' href='/redacao#temas'>
            Escolher outro tema
          </Link>
        </div>
      </section>

      <section className={s.texto} aria-label='A redação'>
        <h2>{tema.tema}</h2>
        <Anotada redacao={r} antes={antes?.modo === 'tela' && r.modo === 'tela' ? antes : null} tema={tema.tema} inicial={treinar?.i ?? 0} />
        <div className={s.outras}>
          <button className='link' onClick={onRever}>
            Mudar a revisão
          </button>
          {r.modo === 'tela' && (
            <button className='link' onClick={() => void copiar()}>
              <span role='status'>{copiado ?? 'Copiar o texto'}</span>
            </button>
          )}
          <Apagar
            onApagar={async () => {
              await apagarRedacao(r.id, uid);
              ir('/redacao');
            }}
          />
        </div>
      </section>
    </div>
  );
}

/**
 * The essay with the notes of its own review: what was ticked in one competency, and the pen over the places of the
 * text that competency looks at. It opens on the next one to train.
 */
function Anotada({ redacao: r, antes, tema, inicial }: { redacao: Redacao; antes: Redacao | null; tema: string; inicial: number }) {
  const [numero, setNumero] = useState(COMPETENCIAS[inicial].numero);
  const i = COMPETENCIAS.findIndex(c => c.numero === numero);
  const c = COMPETENCIAS[i];
  const comCaneta = r.modo === 'tela' && !antes;
  const achou = useMemo(() => comCaneta && destacar(r.texto, c.lente, tema).some(p => p.some(x => x.on)), [c.lente, comCaneta, r.texto, tema]);
  return (
    <div className={s.anotada} data-duas={!!antes}>
      <aside className={s.notas} aria-label='O que você marcou na revisão'>
        <Choices name='ver' legend='O que você marcou em' options={COMPETENCIAS.map(c => ({ value: c.numero, label: c.curto }))} value={numero} onChange={setNumero} />
        <ul key={numero}>
          {c.perguntas
            .filter(q => !q.contra || r.sim.includes(q.id))
            .map(q => {
              const on = r.sim.includes(q.id);
              return (
                <li key={q.id} data-on={on}>
                  <Quadradinho on={on} contra={q.contra} />
                  <span>
                    <span className='sr-only'>{on ? 'Marcada: ' : 'Sem marcar: '}</span>
                    {q.texto}
                  </span>
                </li>
              );
            })}
        </ul>
        {comCaneta && <p className={s.legenda}>{achou ? c.destaque : c.nada}</p>}
      </aside>
      <div className={s.lida}>{antes ? <Comparar antes={antes} depois={r} /> : <Leitura redacao={r} tema={tema} lente={c.lente} inteira />}</div>
    </div>
  );
}

/** The two versions side by side, with what left in one and what came in the other. */
function Comparar({ antes, depois }: { antes: Redacao; depois: Redacao }) {
  const d = useMemo(() => comparar(antes.texto, depois.texto), [antes.texto, depois.texto]);
  const mudou = d.some(x => x.como !== 'igual');
  const lado = (como: 'saiu' | 'entrou') =>
    d
      .filter(x => x.como === 'igual' || x.como === como)
      .map((x, i) =>
        x.como === 'igual' ? (
          <span key={i}>{x.t}</span>
        ) : como === 'saiu' ? (
          <del key={i}>{x.t}</del>
        ) : (
          <ins key={i}>{x.t}</ins>
        )
      );
  return (
    <>
      <p className='muted'>{mudou ? 'O que saiu está riscado na versão de antes. O que entrou está pintado na nova.' : 'O texto das duas versões é o mesmo.'}</p>
      <div className={s.duas}>
        <article>
          <h3>
            Antes{antes.estado === 'feita' && <small> {total(antes)} pontos</small>}
          </h3>
          <div>{lado('saiu')}</div>
        </article>
        <article>
          <h3>
            Agora<small> {total(depois)} pontos</small>
          </h3>
          <div>{lado('entrou')}</div>
        </article>
      </div>
    </>
  );
}
