'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Lost } from '@/components/site/Lost';
import { useFocusMode } from '@/components/site/Shell';
import { paint } from '@/lib/client/cast';
import { useGo } from '@/lib/client/going';
import { caminho } from '@/lib/acervo/folha';
import { useRedacao } from '@/lib/client/redacoes';
import { formatClock } from '@/lib/game/scoring';
import { quantasLinhas, vazia } from '@/lib/redacao/regras';
import { nomeDoTema, temaDe } from '@/lib/redacao/temas';
import type { Redacao, Tema } from '@/lib/redacao/tipos';
import { Conflito } from './Conflito';
import s from './folha.module.css';
import { guardarPagina } from './Leitura';
import { Mesa, ondeEsta, TemaDaFolha, useTempo } from './Mesa';
import { Pronta } from './Pronta';
import { Revisao } from './Revisao';

/** The address keeps the essay, and the page is the same for everyone, so it opens without internet too. */
export function FolhaClient() {
  const id = useSearchParams().get('id') ?? '';
  return <Aberta key={id} id={id} />;
}

/** The sheet before the scripts arrive. The page fills it with what this browser has. */
export function Abrindo() {
  useLayoutEffect(() => (window as { __qmFolha?: () => void }).__qmFolha?.(), []);
  return (
    <div className={s.quadro} aria-busy='true'>
      <div className={`wrap page ${s.abrindo}`}>
        <h1 id='cedo-tema' suppressHydrationWarning>
          Abrindo a folha
        </h1>
        <div id='cedo-texto' className={s.cedo} suppressHydrationWarning />
      </div>
    </div>
  );
}

function Aberta({ id }: { id: string }) {
  const { redacao: r, guardado, conflito, mudar, resolver, subir } = useRedacao(id || null);
  const escrevendo = r?.estado === 'escrevendo';
  useFocusMode(!!r && r.estado !== 'feita');
  const estado = r?.estado;
  // Each part starts from the top; the sheet flies over it.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [estado]);

  if (r === undefined && id) return <Abrindo />;
  const tema = r && temaDe(r.tema);
  if (!r || !tema)
    return (
      <Lost
        who='pombo'
        state='wrong'
        title='Essa redação não está aqui.'
        actions={
          <Link className='btn' href='/redacao'>
            Ver as minhas redações
          </Link>
        }
      >
        Ela pode estar em outra conta, em outro aparelho, ou ter sido apagada.
      </Lost>
    );
  return (
    <div style={paint('pombo')}>
      {escrevendo ? (
        <Escrever r={r} tema={tema} guardado={ondeEsta[guardado]} alerta={guardado === 'solta' || guardado === 'fila'} mudar={mudar} subir={subir} />
      ) : r.estado === 'revisando' ? (
        <div className={s.quadro}>
          <Topo tema={tema} guardado={ondeEsta[guardado]} />
          <div className='wrap page'>
            <h1 className={s.agora}>Agora leia como quem corrige.</h1>
            <p className={s.honesto}>Aqui ninguém corrige por você, nem robô. São as perguntas da Cartilha do INEP, e a nota é a sua opinião.</p>
            <Revisao redacao={r} tema={tema} mudar={mudar} onVoltar={() => mudar({ estado: 'escrevendo' })} onPronta={() => mudar({ estado: 'feita' })} />
          </div>
        </div>
      ) : (
        <div className='wrap page'>
          <nav className={s.volta} aria-label='Onde você está'>
            <Link href='/redacao'>Redação</Link>
            {r.prova && <Link href={caminho(r.prova)}>Prova em que foi escrita</Link>}
          </nav>
          <Pronta redacao={r} tema={tema} onRever={() => mudar({ estado: 'revisando' })} />
        </div>
      )}
      <Conflito redacao={r} conflito={conflito} resolver={resolver} />
    </div>
  );
}

function Topo({ tema, guardado, alerta = false, antes, children }: { tema: Tema; guardado: string; alerta?: boolean; antes?: () => void; children?: React.ReactNode }) {
  const ir = useGo();
  return (
    <div className={s.topo}>
      <button
        className={s.sair}
        onClick={() => {
          antes?.();
          ir('/redacao');
        }}
      >
        Sair
      </button>
      <p className={s.nome}>
        Redação, {nomeDoTema(tema)}
        <small data-alerta={alerta} role={alerta ? 'status' : undefined}>
          {guardado}
        </small>
      </p>
      {children}
    </div>
  );
}

type Mudar = ReturnType<typeof useRedacao>['mudar'];
type Subir = ReturnType<typeof useRedacao>['subir'];

function Escrever({ r, tema, guardado, alerta, mudar, subir }: { r: Redacao; tema: Tema; guardado: string; alerta: boolean; mudar: Mudar; subir: Subir }) {
  const [parado, setParado] = useState(false);
  const semRelogio = r.limite === 0;
  const gasto = useTempo(r.ms, !parado && !semRelogio);
  // The time goes along with each change of the text, so it does not cause saves of its own.
  const comTempo = useCallback<Mudar>(f => mudar(r => ({ ...(typeof f === 'function' ? f(r) : f), ms: Math.round(gasto.current) })), [gasto, mudar]);
  const ultima = useRef({ r, mudar });
  useEffect(() => {
    ultima.current = { r, mudar };
  });
  const guardarTempo = useCallback(() => {
    const { r, mudar } = ultima.current;
    if (!vazia(r) && gasto.current - r.ms > 1000) mudar({ ms: Math.round(gasto.current) });
  }, [gasto]);
  useEffect(() => {
    const some = () => document.hidden && guardarTempo();
    // Before the essay sends itself, which listens to the same event later on.
    document.addEventListener('visibilitychange', some, true);
    return () => document.removeEventListener('visibilitychange', some, true);
  }, [guardarTempo]);

  const pausar = () => {
    setParado(!parado);
    if (parado) return;
    guardarTempo();
    void subir();
  };
  const nada = vazia(r) || (r.modo === 'tela' ? !r.texto.trim() : !quantasLinhas(r));
  const entregar = () => {
    guardarPagina(r.id);
    comTempo({ estado: 'revisando' });
  };
  return (
    <div className={s.quadro}>
      <Topo tema={tema} guardado={guardado} alerta={alerta} antes={guardarTempo}>
        {!semRelogio && <Relogio gasto={gasto} limite={r.limite} parado={parado} onClick={pausar} />}
      </Topo>
      <div className={`wrap page ${s.escrever}`}>
        <TemaDaFolha tema={tema} />
        <Mesa redacao={r} mudar={comTempo} />
        <div className={s.pe}>
          <button className='btn' disabled={nada} onClick={entregar}>
            Entregar e revisar
          </button>
          <p>{nada ? (r.modo === 'tela' ? 'Escreva na folha para poder entregar.' : 'Diga quantas linhas escreveu para poder entregar.') : 'Depois dá para voltar e mudar o texto.'}</p>
        </div>
      </div>
    </div>
  );
}

function Relogio({ gasto, limite, parado, onClick }: { gasto: React.RefObject<number>; limite: number | null; parado: boolean; onClick: () => void }) {
  const [seg, setSeg] = useState(0);
  useEffect(() => {
    const le = () => setSeg(Math.floor(gasto.current / 1000));
    le();
    const t = window.setInterval(le, 500);
    return () => window.clearInterval(t);
  }, [gasto]);
  const resta = limite ? limite * 60 - seg : null;
  return (
    <button className={s.relogio} onClick={onClick} aria-label={parado ? 'Continuar o relógio' : 'Parar o relógio'} data-fim={resta !== null && resta < 0}>
      <span role='timer' aria-live='off'>
        {formatClock(Math.abs(resta ?? seg))}
      </span>
      <small>{parado ? 'Continuar' : resta !== null && resta < 0 ? 'além do tempo' : 'Pausar'}</small>
    </button>
  );
}
