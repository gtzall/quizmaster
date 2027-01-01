import Link from 'next/link';
import { Espia } from '@/components/brand/Espia';
import { betaFechado } from '@/lib/server/beta';
import s from './shell.module.css';

const LINKS = [
  ['/provas', 'Provas'],
  ['/favoritos', 'Favoritos'],
  ['/turmas', 'Turmas'],
  ['/quizzes', 'Quizzes'],
  ['/contato', 'Contato'],
  ['/privacidade', 'Privacidade'],
  ['/termos', 'Termos'],
] as const;

/** The end of every page: the way to the rest, and the class on its way home. */
export function Footer() {
  return (
    <footer className={`shell-foot ${s.foot}`}>
      <div className={s.fim}>
        <p className={s.tchau}>
          <Espia state='asleep' size={64} />
          Até amanhã, turma.
        </p>
        <nav aria-label='Rodapé'>
          <ul>
            {LINKS.map(([href, nome]) => (
              <li key={href}>
                <Link href={href}>{nome}</Link>
              </li>
            ))}
          </ul>
        </nav>
        {betaFechado() && (
          <p className={s.credito}>
            O site está em teste com poucas pessoas. Pode falhar e mudar. <Link href='/contato'>Conte o que você achou</Link>.
          </p>
        )}
        <p className={s.credito}>
          QuizMaster, TCC de Gustavo Almeida. Questões do ENEM: INEP, pela API aberta <a href='https://enem.dev'>enem.dev</a>. Conhecimentos gerais:{' '}
          <a href='https://opentdb.com'>Open Trivia DB</a>, em inglês.
        </p>
      </div>
      <div className={s.cena} aria-hidden='true'>
        {/* eslint-disable @next/next/no-img-element -- drawings of our own, the same file at every size */}
        <img className={s.rua} src='/cena.svg' alt='' width={1920} height={460} loading='lazy' decoding='async' />
        <img className={s.onibus} src='/onibus.svg' alt='' width={860} height={300} loading='lazy' decoding='async' />
        {/* eslint-enable @next/next/no-img-element */}
      </div>
    </footer>
  );
}
