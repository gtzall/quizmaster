import Link from 'next/link';
import { Wordmark } from '@/components/brand/Wordmark';
import { Colecao } from '@/components/home/Colecao';
import { Crowd } from '@/components/home/Crowd';
import s from '@/components/home/home.module.css';
import { Warm } from '@/components/home/Warm';
import { TryOne } from '@/components/home/TryOne';
import { LOCAL_QUESTIONS } from '@/lib/questions/local';
import { shownCount } from '@/lib/server/explanations';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';

export const metadata = { alternates: { canonical: '/' } };

const TRY = [3, 0, 15, 5].map(i => LOCAL_QUESTIONS[i]);

const jsonLd = { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: SITE_URL, description: SITE_DESCRIPTION, inLanguage: 'pt-BR' };

export default async function Home() {
  const explained = await shownCount();
  return (
    <>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className={s.hero}>
        <h1>
          Estudar para o ENEM é melhor com a turma.
        </h1>
        <p className={s.lead} style={{ maxWidth: 'none' }}>
          Questões reais, provas oficiais e o relógio correndo. Escolha quem você é, responda e chame a turma.
        </p>
        <div className={s.buttons}>
          <Link className='btn' href='/treino?ja=1'>
            Responder uma questão
          </Link>
          <Link className='btn soft' href='/desafios'>
            Chamar um amigo
          </Link>
        </div>
        <div className={s.palco}>
          <Wordmark foot className={s.gigante} />
          <Crowd />
        </div>
      </section>

      <Colecao />

      <section className={`wrap ${s.try}`} data-warm>
        <div>
          <h2>Errou? Ela volta amanhã.</h2>
          <p>Cada erro entra na revisão e reaparece no dia certo, até ficar fácil. Experimente com esta.</p>
        </div>
        <TryOne questions={TRY} />
      </section>

      <section className={`wrap ${s.facts}`} data-warm>
        <h2>Bom saber</h2>
        <dl>
          <div>
            <dt>As questões são do ENEM</dt>
            <dd>
              Textos, imagens e gabarito do INEP, pela API aberta <a href='https://enem.dev'>enem.dev</a>. {explained > 1 ? `${explained} delas têm explicação nossa, que diz também por que a alternativa que você marcou não serve.` : 'O INEP divulga só o gabarito, sem explicação.'} Se a API cair, entra um conjunto pequeno de questões nossas, e o site avisa.
            </dd>
          </div>
          <div>
            <dt>Dá para usar sem conta</dt>
            <dd>
              O histórico fica neste navegador. Se depois você <Link href='/cadastro'>criar uma conta</Link>, ele vai junto.
            </dd>
          </div>
          <div>
            <dt>No ranking, só apelido</dt>
            <dd>
              Você escolhe se aparece. Os outros nunca veem seu nome nem seu e-mail, e ninguém manda mensagem para ninguém. <Link href='/privacidade'>Como guardamos seus dados</Link>
            </dd>
          </div>
          <div>
            <dt>Robô é robô</dt>
            <dd>Enquanto tem pouca gente, Tilt, Chip e Titã completam o ranking. Eles sempre aparecem marcados como robôs.</dd>
          </div>
        </dl>
      </section>
      <Warm />
    </>
  );
}
