import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Abertura } from '@/components/provas/Abertura';
import { ListaDaBanca } from '@/components/provas/ListaDaBanca';
import s from '@/components/provas/catalogo.module.css';
import volta from '@/components/provas/prova.module.css';
import { bancaDe, INFO } from '@/lib/acervo/bancas';
import { fichaDe } from '@/lib/acervo/folha';
import { daBanca } from '@/lib/acervo/provas';
import { pageMeta } from '@/lib/site';

type Props = { params: Promise<{ banca: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => INFO.map(b => ({ banca: b.id }));

export async function generateMetadata({ params }: Props) {
  const b = bancaDe((await params).banca) ?? notFound();
  const { openGraph, ...meta } = pageMeta(`Provas: ${b.nome}`, `${daBanca(b.id).length} provas com relógio e correção pelo gabarito oficial. ${b.perfil}`, `/provas/${b.id}`);
  return { ...meta, openGraph: { ...openGraph, images: [{ url: `/provas/capa/${b.id}`, width: 1200, height: 630 }] } };
}

export default async function BancaPage({ params }: Props) {
  const b = bancaDe((await params).banca) ?? notFound();
  const provas = daBanca(b.id).map(fichaDe);
  return (
    <div className='wrap page'>
      <nav className={volta.volta} aria-label='Onde você está'>
        <Link href='/provas'>Provas</Link>
      </nav>
      <Abertura nome={b.nome} quem={b.quem} provas={provas} voa={b.id === 'ita'}>
        <p>
          {b.inteiro}. Para {b.para[0].toLowerCase() + b.para.slice(1)}
        </p>
        <p>
          {b.perfil} {b.quando}
        </p>
        <p>
          Lido na{' '}
          <a href={b.fonte} target='_blank' rel='noreferrer'>
            página oficial
          </a>{' '}
          em {new Date(`${b.conferidoEm}T12:00:00Z`).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}.
        </p>
      </Abertura>
      <ListaDaBanca provas={provas} sigla={b.nome} quem={b.quem} />
      <p className={s.rodape}>O QuizMaster não tem ligação com a banca. Os cadernos abrem no site dela.</p>
    </div>
  );
}
