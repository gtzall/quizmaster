import Link from 'next/link';
import { Lost } from '@/components/site/Lost';

export const metadata = {
  title: 'Página não encontrada',
  description: 'Este endereço não existe no QuizMaster.',
  alternates: { canonical: null },
  openGraph: { title: 'Página não encontrada', description: 'Este endereço não existe no QuizMaster.' },
};

export default function NotFound() {
  return (
    <Lost
      who='pombo'
      state='wrong'
      title='O pombo se perdeu.'
      actions={
        <>
          <Link className='btn' href='/estudar'>
            Ir estudar
          </Link>
          <Link className='btn soft' href='/'>
            Página inicial
          </Link>
        </>
      }
    >
      Erro 404: esta página não existe. O endereço pode ter mudado, ou o quiz é particular e só quem criou abre. Se um link do site trouxe você até aqui,{' '}
      <Link href='/contato?assunto=problema'>conte para a gente</Link>.
    </Lost>
  );
}
