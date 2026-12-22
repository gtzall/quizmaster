import { Page } from '@/components/site/Page';
import { currentUser } from '@/lib/server/auth';
import { classesOf } from '@/lib/server/classes';
import { getPlayer, ownView } from '@/lib/server/players';
import { pageMeta } from '@/lib/site';
import { TurmasClient } from './TurmasClient';

export const metadata = pageMeta('Turmas', 'Um ranking só da sua turma. Crie, passe o link e veja quem está estudando.', '/turmas');

export default async function TurmasPage() {
  const user = await currentUser();
  const player = user ? await getPlayer(user.id) : null;
  return (
    <Page title='Turmas' lead='Um ranking só de vocês. Ninguém de fora vê.'>
      <TurmasClient me={player ? ownView(player) : null} classes={player ? await classesOf(player) : []} />
    </Page>
  );
}
