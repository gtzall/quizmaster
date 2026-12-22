import Link from 'next/link';

export function Footer() {
  return (
    <footer className='site-footer wrap'>
      <div className='footer-row'>
        <p>
          QuizMaster, TCC de Gustavo Almeida. Questões do ENEM: INEP, pela API aberta <a href='https://enem.dev'>enem.dev</a>. Conhecimentos gerais:{' '}
          <a href='https://opentdb.com'>Open Trivia DB</a>, em inglês.
        </p>
        <nav aria-label='Rodapé'>
          <ul>
            <li><Link href='/quizzes'>Quizzes da turma</Link></li>
            <li><Link href='/ranking'>Ranking</Link></li>
            <li><Link href='/turma'>Turmas</Link></li>
            <li><Link href='/conta'>Sua conta</Link></li>
            <li><Link href='/privacidade'>Privacidade</Link></li>
            <li><Link href='/termos'>Termos de uso</Link></li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
