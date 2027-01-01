'use client';

import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { Character } from '@/components/cast';
import { Reportar } from '@/components/avisos/Reportar';
import { Entregando, guardarBolhas, VOO } from '@/components/quiz/Cartao';
import { Mesa, ondeEsta, TemaDaFolha } from '@/components/redacao/Mesa';
import { Conflito } from '@/components/redacao/Conflito';
import { Segmented } from '@/components/ui/Segmented';
import { useFocusMode } from '@/components/site/Shell';
import { Sheet } from '@/components/ui/Sheet';
import { limiteDaFolha, tempo } from '@/lib/acervo/folha';
import { useRedacao } from '@/lib/client/redacoes';
import { MAX_LINHAS } from '@/lib/redacao/linhas';
import { quantasLinhas } from '@/lib/redacao/regras';
import { messageOf } from '@/lib/client/api';
import { paint } from '@/lib/client/cast';
import {
  gasto,
  marcadas,
  type Folha,
  type useFolha,
} from '@/lib/client/folhas';
import { pausa } from '@/lib/client/motion';
import { useLook } from '@/lib/client/look';
import { formatClock } from '@/lib/game/scoring';
import type { ProvaDaPagina } from './ProvaClient';
import s from './folha.module.css';
import { lista, vezes } from './texto';

const largo = '(min-width: 1000px)';
const useLargo = () =>
  useSyncExternalStore(
    f => {
      const m = window.matchMedia(largo);
      m.addEventListener('change', f);
      return () => m.removeEventListener('change', f);
    },
    () => window.matchMedia(largo).matches,
    () => false
  );

/**
 * Whether the board's site answers this browser. A frame never says that it
 * failed, so the same address is asked for its headers. The answer cannot be
 * read from here, but a dead connection, a blocked host or a long silence can.
 */
function useCaderno(url: string, vendo: boolean) {
  const [vez, setVez] = useState(0);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => {
    if (!vendo) return;
    const sinal = AbortSignal.timeout(20_000);
    let fora = false;
    fetch(url, { method: 'HEAD', mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', signal: sinal }).then(
      () => !fora && setFalhou(false),
      () => !fora && setFalhou(true)
    );
    return () => {
      fora = true;
    };
  }, [url, vendo, vez]);
  const denovo = useCallback(() => {
    setFalhou(false);
    setVez(v => v + 1);
  }, []);
  useEffect(() => {
    if (!falhou) return;
    window.addEventListener('online', denovo);
    return () => window.removeEventListener('online', denovo);
  }, [denovo, falhou]);
  return { falhou, vez, denovo };
}

type Mudar = ReturnType<typeof useFolha>['mudar'];

/** The answer sheet: the questions are in the official booklet, the marks and the clock are here. */
export function FolhaRunner({
  prova,
  folha,
  mudar,
  entregar,
  onSair,
  anterior,
}: {
  prova: ProvaDaPagina;
  folha: Folha;
  mudar: Mudar;
  entregar: (label: string, antes?: Promise<void>) => Promise<void>;
  onSair: () => void;
  /** The way back to the sheet that was here before, while this one is empty. */
  anterior: ReactNode;
}) {
  const look = useLook();
  const largo = useLargo();
  const versao =
    prova.versoes.find(v => v.nome === folha.versao) ?? prova.versoes[0];
  const [aolado, setAolado] = useState(true);
  const [fechando, setFechando] = useState(false);
  const [estado, setEstado] = useState<
    'marcando' | 'enviando' | { erro: string }
  >('marcando');
  const [agora, setAgora] = useState(() => Date.now());
  const pausada = folha.pausaDesde !== null;
  const essa = useRedacao(folha.redacao ?? null);
  const { redacao, mudar: mudarRedacao, subir: subirRedacao } = essa;
  const [vendo, setVendo] = useState<'cartao' | 'redacao'>('cartao');
  const escrevendo = vendo === 'redacao' && !!redacao && !!prova.tema;
  const linhas = redacao ? (quantasLinhas(redacao) ?? 0) : 0;

  useEffect(() => {
    const id = window.setInterval(() => setAgora(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const mandar = useCallback(async () => {
    guardarBolhas(folha.id);
    setFechando(false);
    // The essay goes in with the sheet. What was left blank stays open, to be written another day.
    if (linhas) mudarRedacao(r => (r.estado === 'escrevendo' ? { estado: 'revisando' } : {}));
    // The question closes first and the page changes after it: two short steps instead of a long one.
    await pausa(20);
    setEstado('enviando');
    try {
      await entregar(prova.titulo, pausa(VOO));
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch (e) {
      setEstado({ erro: messageOf(e) });
    }
  }, [entregar, folha.id, linhas, mudarRedacao, prova.titulo]);

  // Handed in before, and the correction never arrived: closed page or dropped connection.
  const devia = useRef(folha.ms !== null);
  const redacaoVeio = !folha.redacao || redacao !== undefined;
  useEffect(() => {
    if (!devia.current || !redacaoVeio) return;
    devia.current = false;
    void mandar();
  }, [mandar, redacaoVeio]);
  const preso = typeof estado === 'object';
  // The bars come back with the tap that hands it in, not in the middle of the correction.
  useFocusMode(estado === 'marcando');
  useEffect(() => {
    if (!preso) return;
    const outra = () => void mandar();
    window.addEventListener('online', outra);
    return () => window.removeEventListener('online', outra);
  }, [mandar, preso]);

  const marcar = useCallback(
    (i: number, letra: string) =>
      mudar(f => ({
        ...f,
        marcas:
          f.marcas.slice(0, i) +
          (f.marcas[i] === letra ? '.' : letra) +
          f.marcas.slice(i + 1),
      })),
    [mudar]
  );
  const guardar = useCallback(
    (n: number) =>
      mudar(f => ({
        ...f,
        voltar: f.voltar.includes(n)
          ? f.voltar.filter(x => x !== n)
          : [...f.voltar, n].sort((a, b) => a - b),
      })),
    [mudar]
  );
  const pausar = () => {
    if (!pausada) void subirRedacao();
    mudar(f =>
      f.pausaDesde === null
        ? { ...f, pausaDesde: Date.now() }
        : {
            ...f,
            pausado: f.pausado + Date.now() - f.pausaDesde,
            pausaDesde: null,
          }
    );
  };

  const passou = Math.floor(gasto(folha, agora) / 1000);
  const minutos = limiteDaFolha(prova, folha.redacao);
  const limite = folha.so || !minutos ? null : minutos * 60;
  const resta = limite === null ? null : limite - passou;
  const numeros =
    folha.so ??
    Array.from({ length: folha.marcas.length }, (_, i) => prova.de + i);
  const feitas = marcadas(folha);
  const branco = numeros.filter(n => folha.marcas[n - prova.de] === '.');
  const moldura = largo && aolado && versao.moldura;
  const caderno = useCaderno(versao.prova, moldura);
  const qual = [
    prova.versoes.length > 1 && `Caderno ${folha.versao}`,
    folha.lingua,
  ]
    .filter(Boolean)
    .join(', ');

  if (estado !== 'marcando')
    return (
      <Entregando
        id={folha.id}
        look={look}
        bolhas={numeros.map(n => ({
          n,
          marca:
            folha.marcas[n - prova.de] === '.'
              ? null
              : folha.marcas[n - prova.de],
        }))}
        preso={preso}
        titulo={
          preso ? 'O cartão ainda está com você.' : 'Corrigindo.'
        }
        acoes={
          preso && (
            <button className='btn wide' onClick={() => void mandar()}>
              Entregar de novo
            </button>
          )
        }
      >
        {typeof estado === 'object'
          ? `${estado.erro} As marcas estão guardadas neste navegador. Quando a internet voltar, ele vai sozinho.`
          : 'Comparando com o gabarito oficial.'}
      </Entregando>
    );

  const blocos = prova.blocos.length
    ? prova.blocos
    : [{ nome: '', de: prova.de, ate: prova.de + folha.marcas.length - 1 }];
  return (
    <div className={s.mesa} style={paint(prova.quem)} data-moldura={moldura} data-redacao={escrevendo}>
      <h1 className='sr-only'>Cartão-resposta, {prova.titulo}</h1>
      <div className={s.topo}>
        <button className={s.sair} onClick={onSair}>
          Sair
        </button>
        <p className={s.nome}>
          {prova.titulo}
          <small>
            {[qual, escrevendo && ondeEsta[essa.guardado]]
              .filter(Boolean)
              .join(', ')}
          </small>
        </p>
        {redacao && (
          <div className={s.lados}>
            <Segmented
              name='vendo'
              legend='Cartão ou redação'
              options={[
                { value: 'cartao', label: 'Cartão' },
                { value: 'redacao', label: 'Redação' },
              ]}
              value={vendo}
              onChange={setVendo}
            />
          </div>
        )}
        <button
          className={s.relogio}
          onClick={pausar}
          aria-label={pausada ? 'Continuar o relógio' : 'Pausar o relógio'}
          data-fim={resta !== null && resta < 0}
        >
          <span role='timer' aria-live='off'>
            {formatClock(Math.abs(resta ?? passou))}
          </span>
          <small>
            {pausada
              ? 'Continuar'
              : resta !== null && resta < 0
                ? 'além do tempo'
                : 'Pausar'}
          </small>
        </button>
      </div>

      {moldura && caderno.falhou && (
        <div className={s.semCaderno} role='alert'>
          <Character id={prova.quem} state='wrong' size={190} follow />
          <h2>O caderno não abriu aqui.</h2>
          <p>
            O site da banca não respondeu. As marcas e o relógio continuam ao
            lado. Tente de novo ou abra o caderno no site oficial.
          </p>
          <div className='row'>
            <button className='btn' onClick={caderno.denovo}>
              Tentar de novo
            </button>
            <a
              className='btn soft'
              href={versao.prova}
              target='_blank'
              rel='noreferrer'
            >
              Abrir em outra aba
            </a>
          </div>
        </div>
      )}
      {moldura && !caderno.falhou && (
        <iframe
          key={caderno.vez}
          className={s.caderno}
          src={versao.prova}
          title={`Caderno oficial, ${prova.titulo}, ${folha.versao}`}
          referrerPolicy='no-referrer'
        />
      )}

      <div className={s.lado}>
        {feitas === 0 && !escrevendo && anterior}
        {redacao && !escrevendo && (
          <p className={s.qual}>{[prova.titulo, qual].filter(Boolean).join(', ')}</p>
        )}
        {/* While writing, the line under the theme already opens the booklet, on the right page. */}
        {!moldura && !escrevendo && (
          <div className={s.abrir}>
            <a
              className='btn soft'
              href={versao.prova}
              target='_blank'
              rel='noreferrer'
            >
              Abrir o caderno
            </a>
            <p>
              {largo
                ? 'Ele abre em outra aba. Deixe as duas janelas lado a lado.'
                : 'Ele abre em outra aba. Pode ir e voltar: as marcas e o relógio ficam aqui.'}
            </p>
          </div>
        )}
        {largo && versao.moldura && (
          <p className={s.troca}>
            <button className='link' onClick={() => setAolado(!aolado)}>
              {aolado ? 'Esconder o caderno' : 'Mostrar o caderno ao lado'}
            </button>
            {moldura && (
              <a href={versao.prova} target='_blank' rel='noreferrer'>
                Abrir em outra aba
              </a>
            )}
          </p>
        )}
        {!escrevendo && limite === null && !folha.so && (
          <p className={s.dica}>
            {prova.minutos
              ? `As ${tempo(prova.minutos)} da capa do caderno valiam também para ${prova.dividido}. Por isso o relógio aqui só conta quanto você levou.`
              : 'O caderno desta prova não traz o tempo oficial. Por isso o relógio só conta quanto você levou.'}
          </p>
        )}
        {!escrevendo && <p className={s.dica}>
          {folha.so ? `Refaça a ${lista(folha.so)}. ` : ''}Toque de novo na
          letra para apagar. Toque no número para lembrar de voltar nela.
          <span className={s.teclas}>
            {' '}
            No teclado, as letras marcam e passam para a próxima.
          </span>
        </p>}
        {!escrevendo && !pausada && (
          <Reportar
            sobre='prova'
            id={prova.id}
            nome='esta prova'
            onde='cartao'
            versao={folha.versao}
            numeros={[prova.de, prova.de + folha.marcas.length - 1]}
            className={s.avisar}
          />
        )}

        {pausada ? (
          <div className={s.pausa}>
            <Character id={look} state='asleep' size={150} />
            <h2>Relógio parado.</h2>
            <p>{redacao ? 'As marcas e a redação estão guardadas.' : 'As marcas estão guardadas.'}</p>
            <button className='btn' onClick={pausar}>
              Continuar
            </button>
          </div>
        ) : escrevendo ? (
          <div className={s.redacao} style={paint('pombo')}>
            <TemaDaFolha tema={prova.tema!} nivel={2} curto />
            <Mesa redacao={redacao} mudar={mudarRedacao} estreita={moldura} naProva />
          </div>
        ) : (
          blocos.map(b => {
            const daqui = numeros.filter(n => n >= b.de && n <= b.ate);
            return (
              daqui.length > 0 && (
                <section key={b.nome} className={s.bloco}>
                  {b.nome && (
                    <h2>
                      {b.nome}{' '}
                      <small>
                        {daqui.length === 1
                          ? daqui[0]
                          : `${daqui[0]} a ${daqui.at(-1)}`}
                      </small>
                    </h2>
                  )}
                  <div className={s.linhas}>
                    {daqui.map(n => (
                      <Linha
                        key={n}
                        n={n}
                        i={n - prova.de}
                        marca={folha.marcas[n - prova.de]}
                        letras={prova.letras}
                        voltar={folha.voltar.includes(n)}
                        marcar={marcar}
                        guardar={guardar}
                      />
                    ))}
                  </div>
                </section>
              )
            );
          })
        )}

        <div className={s.pe}>
          {escrevendo && (
            <p className={s.escritas}>
              <b>{linhas}</b> de {MAX_LINHAS} linhas
              <small data-alerta={essa.guardado === 'solta' || essa.guardado === 'fila'}>
                {ondeEsta[essa.guardado]}
              </small>
            </p>
          )}
          <p>
            <b>{feitas}</b> de {numeros.length} marcadas
            {redacao && <small>{linhas === 0 ? 'redação em branco' : linhas === 1 ? '1 linha na redação' : `${linhas} linhas na redação`}</small>}
          </p>
          <button className='btn' onClick={() => setFechando(true)}>
            Entregar
          </button>
        </div>
      </div>

      <Sheet
        open={fechando}
        onClose={() => setFechando(false)}
        label='Entregar o cartão'
      >
        <h2 style={{ fontSize: 28, paddingRight: 48 }}>
          {branco.length
            ? vezes(branco.length, 'questão em branco', 'questões em branco')
            : 'Tudo marcado.'}
        </h2>
        <p className='muted' style={{ margin: '8px 0 20px' }}>
          {branco.length > 0 &&
            branco.length <= 12 &&
            `${branco.length === 1 ? 'Falta' : 'Faltam'} a ${lista(branco)}. `}
          {folha.voltar.length > 0 &&
            `Você queria voltar na ${lista(folha.voltar)}. `}
          {redacao && (linhas ? `A redação vai junto, com ${linhas === 1 ? '1 linha' : `${linhas} linhas`}. ` : 'A redação está em branco. ')}
          Depois de entregar, a correção aparece e o cartão não muda mais.
        </p>
        <div className='stack'>
          <button className='btn wide' onClick={() => void mandar()}>
            {branco.length ? 'Entregar assim mesmo' : 'Entregar e corrigir'}
          </button>
          <button className='btn soft wide' onClick={() => setFechando(false)}>
            {redacao ? 'Continuar a prova' : 'Continuar marcando'}
          </button>
        </div>
      </Sheet>
      {redacao && <Conflito redacao={redacao} conflito={essa.conflito} resolver={essa.resolver} />}
    </div>
  );
}

const Linha = memo(function Linha({
  n,
  i,
  marca,
  letras,
  voltar,
  marcar,
  guardar,
}: {
  n: number;
  i: number;
  marca: string;
  letras: number;
  voltar: boolean;
  marcar: (i: number, l: string) => void;
  guardar: (n: number) => void;
}) {
  const opcoes = [...'ABCDE'.slice(0, letras)];
  const tecla = (e: React.KeyboardEvent<HTMLFieldSetElement>) => {
    const l = e.key.toUpperCase();
    if (e.ctrlKey || e.metaKey || e.altKey || !opcoes.includes(l)) return;
    e.preventDefault();
    if (marca !== l) marcar(i, l);
    const todas = [
      ...document.querySelectorAll<HTMLFieldSetElement>('[data-questao]'),
    ];
    const proxima = todas[todas.indexOf(e.currentTarget) + 1];
    (
      proxima?.querySelector<HTMLInputElement>('input:checked') ??
      proxima?.querySelector('input')
    )?.focus();
  };
  return (
    <fieldset className={s.linha} data-questao={n} onKeyDown={tecla}>
      <legend className='sr-only'>Questão {n}</legend>
      <button
        type='button'
        className={s.numero}
        aria-pressed={voltar}
        aria-label={`Voltar na questão ${n}`}
        onClick={() => guardar(n)}
      >
        {n}
      </button>
      {opcoes.map(l => (
        <label key={l} data-on={marca === l}>
          <input
            type='radio'
            name={`q${n}`}
            value={l}
            checked={marca === l}
            onChange={() => undefined}
            onClick={() => marcar(i, l)}
          />
          <span data-bolha={marca === l ? n : undefined}>{l}</span>
        </label>
      ))}
    </fieldset>
  );
});
