import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { toCharacter } from '@/components/cast/types';
import { currentUser } from '@/lib/server/auth';
import { getChallenge } from '@/lib/server/challenges';
import { SITE_NAME } from '@/lib/site';
import { ChallengeClient } from './ChallengeClient';

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getChallenge((await params).code);
  if (!c) notFound();
  const title = `Desafio: ${c.questions.length} questões`;
  // No nickname and no score in the preview: it shows in any chat the link lands in.
  const description = 'Responda as mesmas questões e veja quem acertou mais, uma por uma.';
  return { title, description, alternates: { canonical: null }, robots: { index: false }, openGraph: { title, description, siteName: SITE_NAME, images: [{ url: '/opengraph-image.jpg', width: 1200, height: 630 }] } };
}

export default async function ChallengePage({ params }: Props) {
  const [c, user] = await Promise.all([params.then(p => getChallenge(p.code)), currentUser()]);
  if (!c) notFound();
  return <ChallengeClient code={c.code} label={c.label} count={c.questions.length} by={{ nick: c.by.nick, look: toCharacter(c.by.look) }} sender={!!user && user.id === c.by.userId} />;
}
