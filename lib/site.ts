import type { Metadata } from 'next';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://tcc-2-0-ten.vercel.app').replace(/\/$/, '');
export const SITE_NAME = 'QuizMaster';
export const SITE_DESCRIPTION =
  'Estude com questões reais do ENEM de 2009 a 2023: simulado cronometrado, treino com correção na hora, modo estudo e duelo contra o robô.';

/** Per-page title, description, canonical and Open Graph in one call. */
export function pageMeta(title: string, description: string, path: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    // A page's openGraph replaces the layout's whole object, so the shared parts repeat here.
    openGraph: { type: 'website', locale: 'pt_BR', siteName: SITE_NAME, title, description, url: path, images: [{ url: '/opengraph-image.jpg', width: 1200, height: 630 }] },
  };
}
