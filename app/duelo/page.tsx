import { pageMeta } from '@/lib/site';
import { DueloClient } from './DueloClient';

export const metadata = pageMeta('Duelo contra o robô', 'Dez rodadas contra um robô que erra e demora conforme o nível. Mesma questão, mesmo tempo e regras claras.', '/duelo');

export default function DueloPage() {
  return <DueloClient />;
}
