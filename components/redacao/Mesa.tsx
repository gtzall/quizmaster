'use client';

import {
  memo,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Segmented } from '@/components/ui/Segmented';
import { Sheet } from '@/components/ui/Sheet';
import {
  lembrarLetra,
  type Guardado,
  type useRedacao,
} from '@/lib/client/redacoes';
import {
  CABE,
  LETRAS,
  linhasDe,
  MAX_LINHAS,
  POUCAS_LINHAS,
} from '@/lib/redacao/linhas';
import { MAX_PLANO, MAX_TEXTO } from '@/lib/redacao/regras';
import { nomeDoTema, propostaDe } from '@/lib/redacao/temas';
import type { Plano, Redacao, Tema } from '@/lib/redacao/tipos';
import s from './mesa.module.css';
import { Pagina } from './Pagina';

type Mudar = ReturnType<typeof useRedacao>['mudar'];

const PARTES: { id: keyof Plano; nome: string; dica: string }[] = [
  { id: 'tese', nome: 'Minha opinião', dica: 'O que você defende, numa frase' },
  {
    id: 'arg1',
    nome: 'Primeiro argumento',
    dica: 'Por que é assim, e como você prova',
  },
  {
    id: 'arg2',
    nome: 'Segundo argumento',
    dica: 'Outro motivo, com outra prova',
  },
  {
    id: 'proposta',
    nome: 'Proposta',
    dica: 'Quem faz, o quê, como e para quê',
  },
];

export const ondeEsta: Record<Guardado, string> = {
  conta: 'Guardada na conta',
  aqui: 'Guardada neste aparelho',
  indo: 'Guardando',
  fila: 'Guardada aqui, vai para a conta quando a conexão voltar',
  solta: 'Este navegador não guarda nada. Copie o texto antes de sair.',
};

/** Grows with the text, so the page scrolls and the keyboard never covers the line being written. */
function useAltura(valor: string) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const e = ref.current!;
    if (CSS.supports('field-sizing', 'content')) return;
    e.style.height = 'auto';
    e.style.height = `${e.scrollHeight}px`;
  }, [valor]);
  return ref;
}

const Parte = memo(function Parte({
  parte,
  valor,
  mudar,
}: {
  parte: (typeof PARTES)[number];
  valor: string;
  mudar: Mudar;
}) {
  const ref = useAltura(valor);
  return (
    <div className={s.parte}>
      <label htmlFor={`plano-${parte.id}`}>{parte.nome}</label>
      <textarea
        ref={ref}
        id={`plano-${parte.id}`}
        rows={2}
        maxLength={MAX_PLANO}
        placeholder={parte.dica}
        value={valor}
        onChange={e =>
          mudar(r => ({ plano: { ...r.plano, [parte.id]: e.target.value } }))
        }
      />
    </div>
  );
});

export function TemaDaFolha({
  tema,
  nivel = 1,
  curto = false,
}: {
  tema: Tema;
  nivel?: 1 | 2;
  /** Inside an exam, which already says its own name. */ curto?: boolean;
}) {
  const H = `h${nivel}` as const;
  return (
    <header className={s.tema} data-curto={curto}>
      <H>{tema.tema}</H>
      <p>
        {!curto && <span className={s.deOnde}>{nomeDoTema(tema)}. </span>}
        <a href={propostaDe(tema)} target='_blank' rel='noreferrer'>
          Textos de apoio, página {tema.pagina} do caderno
        </a>
      </p>
    </header>
  );
}

/** Plan, sheet and the 30 lines, side by side when there is room. */
export function Mesa({
  redacao: r,
  mudar,
  estreita = false,
  naProva = false,
}: {
  redacao: Redacao;
  mudar: Mudar;
  /** Beside the booklet of an exam. */ estreita?: boolean;
  /** In an exam nobody asked before where it is written. */ naProva?: boolean;
}) {
  const papel = r.modo === 'papel';
  const [lado, setLado] = useState<'folha' | 'plano'>('folha');
  const [medindo, setMedindo] = useState(false);
  const texto = useDeferredValue(r.texto);
  const linhas = useMemo(
    () => linhasDe(papel ? '' : texto, r.letra),
    [papel, r.letra, texto]
  );
  const n = papel ? (r.linhasNoPapel ?? 0) : linhas.length;
  const ref = useAltura(r.texto);
  const temPlano = Object.values(r.plano).some(p => p.trim());

  const usarPlano = () => {
    mudar(r => ({
      texto: PARTES.map(p => r.plano[p.id].trim())
        .filter(Boolean)
        .join('\n')
        .slice(0, MAX_TEXTO),
    }));
    setLado('folha');
    requestAnimationFrame(() => ref.current?.focus());
  };
  const escolherLetra = (cabe: number) => {
    lembrarLetra(cabe);
    mudar({ letra: cabe });
  };
  const aviso =
    n > MAX_LINHAS
      ? `A folha oficial acaba na linha 30. ${n - MAX_LINHAS === 1 ? 'Sobrou uma linha' : `Sobraram ${n - MAX_LINHAS} linhas`}.`
      : n > 0 && n <= POUCAS_LINHAS
        ? 'Até 7 linhas escritas, a redação oficial leva zero.'
        : null;

  return (
    <div className={s.mesa} data-lado={lado} data-estreita={estreita}>
      <div className={s.modos} data-prova={naProva}>
        {naProva && (
          <Segmented
            name='modo'
            legend='Onde você vai escrever'
            options={[
              { value: 'tela', label: 'Na tela' },
              { value: 'papel', label: 'No papel' },
            ]}
            value={r.modo}
            onChange={modo => mudar({ modo })}
          />
        )}
        <div className={s.abas}>
          <Segmented
            name='lado'
            legend='O que você quer ver'
            options={[
              { value: 'plano', label: 'Plano' },
              { value: 'folha', label: 'Folha' },
            ]}
            value={lado}
            onChange={setLado}
          />
        </div>
      </div>

      <section className={s.plano} aria-labelledby='plano'>
        <h2 id='plano'>Plano</h2>
        {PARTES.map(p => (
          <Parte key={p.id} parte={p} valor={r.plano[p.id]} mudar={mudar} />
        ))}
        {!papel && temPlano && !r.texto.trim() && (
          <button className='btn soft small wide' onClick={usarPlano}>
            Começar os parágrafos com ele
          </button>
        )}
      </section>

      <section className={s.folha} aria-label='Folha de redação'>
        {papel ? (
          <div className={s.noPapel}>
            <h2>Escreva na folha de papel.</h2>
            <p>
              Use uma folha com 30 linhas e caneta preta, como na prova. Deixe
              esta tela aberta para ver o tema.
            </p>
            <label htmlFor='linhas'>Quantas linhas você escreveu</label>
            <input
              id='linhas'
              className='input'
              type='number'
              inputMode='numeric'
              min={0}
              max={60}
              value={r.linhasNoPapel ?? ''}
              onChange={e =>
                mudar({
                  linhasNoPapel:
                    e.target.value === ''
                      ? null
                      : Math.min(
                          60,
                          Math.max(0, Math.round(Number(e.target.value)) || 0)
                        ),
                })
              }
            />
            <p className='muted'>Conte também o título, se tiver.</p>
          </div>
        ) : (
          <textarea
            ref={ref}
            className={s.escrita}
            aria-label='Texto da redação'
            aria-describedby='conta-linhas'
            placeholder='Comece aqui'
            lang='pt-BR'
            spellCheck={false}
            autoCorrect='off'
            autoCapitalize='sentences'
            maxLength={MAX_TEXTO}
            value={r.texto}
            onChange={e => mudar({ texto: e.target.value })}
          />
        )}
      </section>

      <aside className={s.conta} aria-label='Linhas'>
        <div className={s.mini} data-pagina>
          <Pagina linhas={linhas} cabe={r.letra} contadas={papel ? n : 0} />
        </div>
        <div className={s.quanto}>
          <p id='conta-linhas'>
            <b>{n}</b> de {MAX_LINHAS} linhas
          </p>
          {aviso && (
            <p className={s.aviso} data-forte={n > MAX_LINHAS} role='status'>
              {aviso}
            </p>
          )}
          {!papel && (
            <p className={s.estima}>
              É uma estimativa: uma linha sua com {r.letra} letras.{' '}
              <button className='link' onClick={() => setMedindo(true)}>
                Acertar pela minha letra
              </button>
            </p>
          )}
        </div>
      </aside>

      <Sheet
        open={medindo}
        onClose={() => setMedindo(false)}
        label='Tamanho da letra'
      >
        <Medir
          letra={r.letra}
          onEscolher={c => {
            escolherLetra(c);
            setMedindo(false);
          }}
        />
      </Sheet>
    </div>
  );
}

const FRASE =
  'Quem escreve todo dia descobre que a letra muda pouco, mas que a ideia fica mais clara quando a mão já sabe o caminho da linha inteira';

/** The estimate made from the hand of the student instead of an average. */
function Medir({
  letra,
  onEscolher,
}: {
  letra: number;
  onEscolher: (cabe: number) => void;
}) {
  const palavras = FRASE.split(' ');
  return (
    <>
      <h2 style={{ fontSize: 28 }}>Quanto cabe numa linha sua?</h2>
      <p style={{ marginTop: 10 }}>
        Copie esta frase no papel, com a letra da prova, numa linha só. Depois
        toque na última palavra que coube.
      </p>
      <p className={s.frase}>
        {palavras.map((p, i) => {
          const cabe = palavras.slice(0, i + 1).join(' ').length;
          return (
            <button
              key={i}
              disabled={cabe < CABE.min}
              data-on={cabe <= letra}
              aria-label={`${p}, ${cabe} letras`}
              onClick={() => onEscolher(cabe)}
            >
              {p}
            </button>
          );
        })}
      </p>
      <h3 style={{ fontSize: 20, marginTop: 22 }}>Sem papel por perto</h3>
      <div className={s.letras}>
        {LETRAS.map(l => (
          <button
            key={l.id}
            className='btn soft'
            aria-pressed={letra === l.cabe}
            onClick={() => onEscolher(l.cabe)}
          >
            {l.nome}
          </button>
        ))}
      </div>
      <p className='hint' style={{ marginTop: 14 }}>
        O INEP não diz quantas letras cabem numa linha. Seis das dez redações
        publicadas na Cartilha 2026 passam de 2.900 letras, e couberam nas 30
        linhas: dá perto de 97 por linha, letra pequena. Grande (65) e média
        (80) são contas nossas.
      </p>
    </>
  );
}

/** Runs only with the page open. It counts on its own, so the text is not drawn again each second. */
export function useTempo(inicial: number, anda: boolean) {
  const gasto = useRef(inicial);
  useEffect(() => {
    if (!anda) return;
    let antes = Date.now();
    const passa = () => {
      const agora = Date.now();
      // A computer that slept does not count the night.
      if (!document.hidden) gasto.current += Math.min(agora - antes, 5000);
      antes = agora;
    };
    const t = window.setInterval(passa, 1000);
    return () => {
      passa();
      window.clearInterval(t);
    };
  }, [anda]);
  return gasto;
}
