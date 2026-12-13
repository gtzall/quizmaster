import Link from 'next/link';
import { GiantCor } from '@/components/home/GiantCor';
import { HeroQuestion } from '@/components/home/HeroQuestion';
import { Modes } from '@/components/home/Modes';
import s from '@/components/home/home.module.css';
import { LOCAL_QUESTIONS } from '@/lib/questions/local';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';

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
    <div className='on-cor'>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <GiantCor />
      <div className={s.printed}>
        <p className={`wrap ${s.what}`}>
          <span>Caderno de questões do ENEM, provas de 2009 a 2023</span>
          <span>Grátis, com ou sem conta</span>
        </p>
      </div>

      <section className='wrap' aria-labelledby='como'>
        <h1 id='como' className={s.ask}>
          Como você quer estudar hoje?
        </h1>
        <Modes />
        <p className={s.keys}>Dá para responder pelo teclado: A a E, ou 1 a 5.</p>
      </section>

      <div className={s.inside}>
        <div className={s.page}>
          <HeroQuestion questions={heroQuestions} />
        </div>
        <p className={s.aside}>
          Esta é só aquecimento, escrita para o QuizMaster. As da prova são as do ENEM mesmo, com ano e área em cada uma.
        </p>
      </div>

      <section className={`wrap ${s.back}`} aria-label='Sobre as questões e a sua conta'>
        <dl style={{ margin: 0 }}>
          <div className={s.row}>
            <dt>Provas do ENEM</dt>
            <dd>
              Textos, imagens e gabarito do INEP, pela API aberta <a href='https://enem.dev'>enem.dev</a>. Se ela cair, entra um conjunto pequeno de
              questões nossas, e o site avisa.
            </dd>
          </div>
          <div className={s.row}>
            <dt>Conhecimentos gerais</dt>
            <dd>Do Open Trivia DB. Estão em inglês e aparecem marcadas assim.</dd>
          </div>
          <div className={s.row}>
            <dt>Quizzes da turma</dt>
            <dd>
              Com conta, você monta o seu e passa o link. Para entrar na <Link href='/quizzes'>lista pública</Link>, alguém revisa antes.
            </dd>
          </div>
          <div className={s.row}>
            <dt>Sem conta</dt>
            <dd>
              Seu histórico fica neste navegador. Se depois você <Link href='/cadastro'>criar uma conta</Link>, ele vai junto.
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
