import Link from 'next/link';

export function Footer() {
  return (
    <footer className='site-footer'>
      <div className='wrap'>
        <div className='footer-grid'>
          <div>
            <p style={{ maxWidth: '38ch' }}>
              Trabalho de conclusão de curso de Gustavo Almeida. As questões do ENEM vêm da API aberta{' '}
              <a href='https://enem.dev' rel='noopener'>enem.dev</a>, com as provas do INEP. Conhecimentos gerais vêm do{' '}
              <a href='https://opentdb.com' rel='noopener'>Open Trivia DB</a>, em inglês.
            </p>
          </div>
          <div>
            <h2>Estudar</h2>
            <ul>
              <li><Link href='/prova'>Prova ENEM</Link></li>
              <li><Link href='/treino'>Treino rápido</Link></li>
              <li><Link href='/estudo'>Modo estudo</Link></li>
              <li><Link href='/duelo'>Duelo contra o robô</Link></li>
            </ul>
          </div>
          <div>
            <h2>O site</h2>
            <ul>
              <li><Link href='/quizzes'>Quizzes da turma</Link></li>
              <li><Link href='/conta'>Sua conta</Link></li>
              <li><Link href='/privacidade'>Privacidade</Link></li>
              <li><Link href='/termos'>Termos de uso</Link></li>
            </ul>
          </div>
        </div>
        <p className='footer-word' aria-hidden='true'>
          QuizMaster
        </p>
        <div className='footer-small'>
          <span>QuizMaster, por Gustavo Almeida.</span>
          <span>Questões do ENEM: INEP, via enem.dev.</span>
        </div>
      </div>
    </footer>
  );
}
