import type { MetadataRoute } from 'next';
import { listApproved } from '@/lib/server/quizzes';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ['', '/estudar', '/treino', '/prova', '/estudo', '/desafios', '/duelo', '/ranking', '/turmas', '/quizzes', '/cadastro', '/privacidade', '/termos'].map(p => ({
    url: `${SITE_URL}${p}`,
    changeFrequency: 'weekly' as const,
    priority: p === '' ? 1 : 0.7,
  }));
  const quizzes = await listApproved().catch(() => []);
  return [...pages, ...quizzes.map(q => ({ url: `${SITE_URL}/quizzes/${q.id}`, lastModified: q.updatedAt }))];
}
