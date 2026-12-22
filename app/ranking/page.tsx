import { JoinRanking } from '@/components/ranking/JoinRanking';
import { RankingClient } from '@/components/ranking/RankingClient';
import { currentUser } from '@/lib/server/auth';
import { getPlayer, ownView, ranking } from '@/lib/server/players';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('Ranking', 'Quem mais acertou na semana, no mês e no ano. Só apelidos, com pontos conferidos pelo servidor.', '/ranking');

export default async function RankingPage() {
  const user = await currentUser();
  const me = user ? await getPlayer(user.id) : null;
  return (
    <>
      <h1 className='sr-only'>Ranking</h1>
      <RankingClient key={`${me?.nick}-${me?.open}`} initial={await ranking(me)} title='Ranking'>
        <JoinRanking key={String(me?.open)} me={me ? ownView(me) : null} />
      </RankingClient>
    </>
  );
}
