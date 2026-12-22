import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { RankingClient } from '@/components/ranking/RankingClient';
import { CLASS_NAMES } from '@/lib/game/classes';
import { currentUser } from '@/lib/server/auth';
import { getClass } from '@/lib/server/classes';
import { getPlayer, ownView, ranking } from '@/lib/server/players';
import { SITE_NAME } from '@/lib/site';
import { ClassCard, JoinClass, RemoveButton } from './ClassClient';

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getClass((await params).code);
  if (!c) notFound();
  const title = CLASS_NAMES[c.name];
  const description = 'Entre na turma com um apelido e veja quem está estudando.';
  return { title, description, alternates: { canonical: null }, robots: { index: false }, openGraph: { title, description, siteName: SITE_NAME, images: [{ url: '/opengraph-image.jpg', width: 1200, height: 630 }] } };
}

export default async function ClassPage({ params }: Props) {
  const [c, user] = await Promise.all([params.then(p => getClass(p.code)), currentUser()]);
  if (!c) notFound();
  const name = CLASS_NAMES[c.name];
  const player = user ? await getPlayer(user.id) : null;
  if (!player?.classes.includes(c.code)) return <JoinClass code={c.code} name={name} me={player ? ownView(player) : null} />;
  const me = ownView(player);
  const owner = c.ownerId === player.userId;
  const view = await ranking(player, c.code);
  return (
    <RankingClient key={me.nick} view={view} title={name} me={me} inside outside='' badges={false} rowAction={owner ? { code: c.code, Button: RemoveButton } : undefined}>
      <ClassCard code={c.code} name={name} owner={owner} alone={view.people < 2} />
    </RankingClient>
  );
}
