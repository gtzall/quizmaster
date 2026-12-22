import { fetchEnemYears } from '@/lib/questions/enem';
import { pageMeta } from '@/lib/site';
import { ProvaClient } from './ProvaClient';

export const metadata = pageMeta('Prova do ENEM', 'Simulado com questões reais do ENEM, cronometrado no ritmo da prova e com resultado por área.', '/prova');

export default async function ProvaPage() {
  return <ProvaClient years={await fetchEnemYears()} />;
}
