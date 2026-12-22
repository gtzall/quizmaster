import { fetchEnemYears } from '@/lib/questions/enem';
import { pageMeta } from '@/lib/site';
import { EstudoClient } from './EstudoClient';

export const metadata = pageMeta('Modo estudo', 'Questões do ENEM sem relógio: escolha o ano e a área, responda no seu tempo e veja o gabarito.', '/estudo');

export default async function EstudoPage() {
  return <EstudoClient years={await fetchEnemYears()} />;
}
