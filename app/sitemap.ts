import type { MetadataRoute } from 'next';
import { INFO } from '@/lib/acervo/bancas';
import { caminho } from '@/lib/acervo/folha';
import { PROVAS } from '@/lib/acervo/provas';
import { listApproved } from '@/lib/server/quizzes';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ['', '/estudar', '/treino', '/treino/nivel', '/prova', '/provas', '/provas/plano', '/estudo', '/redacao', '/desafios', '/duelo', '/ranking', '/turmas', '/quizzes', '/cadastro', '/contato', '/privacidade', '/termos'].map(p => ({
    url: `${SITE_URL}${p}`,
    changeFrequency: 'weekly' as const,
    priority: p === '' ? 1 : 0.7,
  }));
  const provas = [...INFO.map(b => `/provas/${b.id}`), ...PROVAS.map(p => caminho(p.id))].map(p => ({ url: `${SITE_URL}${p}` }));
  const quizzes = await listApproved().catch(() => []);
  return [...pages, ...provas, ...quizzes.map(q => ({ url: `${SITE_URL}/quizzes/${q.id}`, lastModified: q.updatedAt }))];
}
