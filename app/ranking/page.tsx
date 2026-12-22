import { JoinRanking } from '@/components/ranking/JoinRanking';
import { RankingClient } from '@/components/ranking/RankingClient';
import { currentUser } from '@/lib/server/auth';
import { getPlayer, ownView, ranking } from '@/lib/server/players';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('Ranking', 'Quem mais acertou na semana, no mês e no ano. Só apelidos, com cada resposta conferida pelo servidor.', '/ranking');

export default async function RankingPage() {
  const user = await currentUser();
  const player = user ? await getPlayer(user.id) : null;
  const me = player ? ownView(player) : null;
  return (
    <RankingClient key={`${me?.nick}-${me?.open}`} view={await ranking(player)} title='Ranking' me={me} inside={!!me?.open} outside={me ? 'Escolha um apelido para entrar' : 'Seu lugar está guardado aqui'}>
      <JoinRanking me={me} />
    </RankingClient>
  );
}
