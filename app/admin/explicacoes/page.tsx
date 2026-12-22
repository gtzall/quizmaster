import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Reading } from '@/components/quiz/QuestionView';
import { Page } from '@/components/site/Page';
import { EXPLAINED } from '@/lib/questions/explicadas';
import raw from '@/lib/questions/explicadas.json';
import { isAdmin } from '@/lib/server/auth';

export const metadata = { title: 'Explicações', description: 'Leitura das explicações escritas pelo QuizMaster.', alternates: { canonical: null }, robots: { index: false, follow: false } };

/** For the owner to read each explanation beside its question. Corrections go in lib/questions/explicadas.json. */
export default async function ExplicacoesPage() {
  if (!(await isAdmin())) redirect('/admin');
  return (
    <Page narrow title='Explicações' lead={`${raw.length} questões do ENEM com explicação nossa. Para corrigir, edite lib/questions/explicadas.json.`}>
      <Link className='btn soft small' href='/admin' style={{ marginBottom: 20 }}>
        Voltar para a moderação
      </Link>
      <ol className='stack' style={{ gap: 16 }}>
        {EXPLAINED.map((q, i) => (
          <li key={q.id} className='card'>
            <Reading question={q} index={i} />
            <ul style={{ margin: '14px 0' }}>
              {q.alternatives.map((a, j) => (
                <li key={a.letter} style={j === q.correct ? { fontWeight: 700 } : undefined}>
                  {a.letter}. {a.text}
                  {j === q.correct && ' (gabarito do INEP)'}
                </li>
              ))}
            </ul>
            <div className='note stack' style={{ margin: 0 }}>
              {[...raw[i].explicacao.passos, raw[i].explicacao.porque].map(p => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </li>
        ))}
      </ol>
    </Page>
  );
}
