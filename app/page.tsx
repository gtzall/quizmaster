import Link from 'next/link';
import { HeroQuestion } from '@/components/home/HeroQuestion';
import { ModeCards } from '@/components/modes/ModeCards';
import { LOCAL_QUESTIONS } from '@/lib/questions/local';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';
import s from './home.module.css';

export const metadata = {
  alternates: { canonical: '/' },
};

const heroQuestions = [3, 0, 15, 5].map(i => LOCAL_QUESTIONS[i]);

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  inLanguage: 'pt-BR',
};

export default function Home() {
  return (
    <>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className='wrap'>
        <div className={s.hero}>
          <div>
            <h1 className={s.title}>
              A prova do ENEM, <em>questão por questão.</em>
            </h1>
            <p className={s.lede}>
              Questões reais das provas de 2009 a 2023, com o ano e a área de cada uma. Faça um simulado com relógio, treine dez questões
              ou dispute com um robô que também erra.
            </p>
            <div className={s.ctas}>
              <Link href='/prova' className='btn btn-pen'>
                Fazer um simulado
              </Link>
              <Link href='/treino' className='btn btn-ghost'>
                Treinar 10 questões
              </Link>
            </div>
            <p className={s.scribble} aria-hidden='true'>
              responda aqui mesmo: teclas 1 a 5
            </p>
          </div>
          <HeroQuestion questions={heroQuestions} />
        </div>
      </section>

      <section className='section wrap' aria-labelledby='modos'>
        <h2 id='modos' className={s.h2}>
          Quatro jeitos de estudar
        </h2>
        <ModeCards />
      </section>

      <section className='section wrap' aria-labelledby='fontes'>
        <h2 id='fontes' className={s.h2}>
          De onde vêm as questões
        </h2>
        <div className={s.sources}>
          <div className={s.source}>
            <h3>ENEM, de 2009 a 2023</h3>
            <p>
              Provas oficiais do INEP pela API aberta <a href='https://enem.dev'>enem.dev</a>, com textos, imagens e gabarito. Toda questão mostra
              o ano e a área.
            </p>
          </div>
          <div className={s.source}>
            <h3>Open Trivia DB</h3>
            <p>Conhecimentos gerais para variar o treino. Está em inglês e aparece marcado assim.</p>
          </div>
          <div className={s.source}>
            <h3>Quizzes da turma</h3>
            <p>
              Quem tem conta monta o próprio quiz e compartilha por link. Para aparecer na <Link href='/quizzes'>lista pública</Link>, passa
              pela moderação.
            </p>
          </div>
          <div className={s.source}>
            <h3>Banco de reserva</h3>
            <p>Se uma API cair, entra um conjunto pequeno de questões escritas para o QuizMaster, com explicação. O site avisa quando isso acontece.</p>
          </div>
        </div>
      </section>

      <section className='section wrap' aria-labelledby='conta'>
        <div className={`sheet ${s.guest}`}>
          <div>
            <h2 id='conta' className={s.h2} style={{ marginBottom: 12 }}>
              Sem conta também dá.
            </h2>
            <p style={{ maxWidth: '56ch' }}>
              Seu histórico fica guardado neste navegador. Se depois criar uma conta, ele vai junto, e aí você vê a evolução por área em qualquer
              aparelho.
            </p>
          </div>
          <Link href='/cadastro' className='btn'>
            Criar conta
          </Link>
        </div>
      </section>
    </>
  );
}
