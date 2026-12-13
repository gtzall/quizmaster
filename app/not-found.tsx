import Link from 'next/link';
import { Booklet } from '@/components/site/Booklet';
import { PenStrike } from '@/components/quiz/PenMarks';

export const metadata = {
  title: 'Página não encontrada',
  description: 'Este endereço não existe no QuizMaster.',
  alternates: { canonical: null },
  openGraph: { title: 'Página não encontrada', description: 'Este endereço não existe no QuizMaster.' },
};

export default function NotFound() {
  return (
    <Booklet>
      <div className='sheet' style={{ marginTop: 'clamp(24px, 5vw, 72px)' }}>
        <h1 style={{ fontSize: 'clamp(64px, 15vw, 230px)', letterSpacing: '-0.06em', lineHeight: 0.85 }}>
          <span style={{ position: 'relative', whiteSpace: 'nowrap' }}>
            Questão 404
            <PenStrike />
          </span>
        </h1>
        <p className='hand' aria-hidden='true' style={{ fontSize: 'clamp(46px, 6vw, 84px)', lineHeight: 1, color: 'var(--red)', transform: 'rotate(-3deg)', margin: '18px 0 26px' }}>
          anulada
        </p>
        <p style={{ maxWidth: '54ch' }}>Esta página não existe. O endereço pode ter mudado, ou o quiz é de quem criou e ninguém mais abre.</p>
        <Link className='btn' href='/'>
          Voltar para a questão 1
        </Link>
      </div>
    </Booklet>
  );
}
