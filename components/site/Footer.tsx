import Link from 'next/link';
import s from './shell.module.css';

export function Footer() {
  return (
    <footer className={`shell-foot ${s.foot}`}>
      <p>
        QuizMaster, TCC de Gustavo Almeida. Questões do ENEM: INEP, pela API aberta <a href='https://enem.dev'>enem.dev</a>. Conhecimentos gerais:{' '}
        <a href='https://opentdb.com'>Open Trivia DB</a>, em inglês.
      </p>
      <nav aria-label='Rodapé'>
        <ul>
          <li>
            <Link href='/provas'>Provas</Link>
          </li>
          <li>
            <Link href='/favoritos'>Favoritos</Link>
          </li>
          <li>
            <Link href='/turmas'>Turmas</Link>
          </li>
          <li>
            <Link href='/quizzes'>Quizzes</Link>
          </li>
          <li>
            <Link href='/privacidade'>Privacidade</Link>
          </li>
          <li>
            <Link href='/termos'>Termos</Link>
          </li>
        </ul>
      </nav>
    </footer>
  );
}
