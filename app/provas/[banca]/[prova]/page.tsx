import { notFound } from 'next/navigation';
import { ProvaClient } from '@/components/provas/ProvaClient';
import { paraPagina, tituloDe } from '@/lib/acervo/pagina';
import { PROVAS, provaDe } from '@/lib/acervo/provas';
import { pageMeta } from '@/lib/site';

type Props = { params: Promise<{ banca: string; prova: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => PROVAS.map(p => ({ banca: p.banca, prova: p.id.slice(p.banca.length + 1) }));

const achar = async ({ params }: Props) => {
  const { banca, prova } = await params;
  return provaDe(`${banca}-${prova}`) ?? notFound();
};

export async function generateMetadata(props: Props) {
  const p = await achar(props);
  const { openGraph, ...meta } = pageMeta(tituloDe(p), `Caderno oficial, relógio e correção com o gabarito da banca: ${p.versoes[0].chave.length} questões.`, `/provas/${p.banca}/${p.id.slice(p.banca.length + 1)}`);
  // The picture comes from opengraph-image.tsx beside the board.
  return { ...meta, openGraph: { ...openGraph, images: [{ url: `/provas/capa/${p.id}`, width: 1200, height: 630 }] } };
}

export default async function ProvaPage(props: Props) {
  return <ProvaClient prova={paraPagina(await achar(props))} />;
}
