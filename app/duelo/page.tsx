import { pageMeta } from '@/lib/site';
import { DueloClient } from './DueloClient';

export const metadata = pageMeta('Duelo contra o robô', 'Dez rodadas contra um robô que erra e demora conforme o nível. Mesma questão, mesmo tempo e regras claras.', '/duelo');

export default function DueloPage() {
  return (
    <div className='wrap'>
      <header className='page-head'>
        <h1>Duelo contra o robô</h1>
        <p>Mesma questão, mesmo relógio. O robô erra de verdade, e quanto mais fácil o nível, mais ele erra e mais demora.</p>
      </header>
      <DueloClient />
    </div>
  );
}
