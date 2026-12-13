import { Booklet, BookletHead } from '@/components/site/Booklet';
import { pageMeta } from '@/lib/site';
import { DueloClient } from './DueloClient';

export const metadata = pageMeta('Duelo contra o robô', 'Dez rodadas contra um robô que erra e demora conforme o nível. Mesma questão, mesmo tempo e regras claras.', '/duelo');

export default function DueloPage() {
  return (
    <Booklet>
      <BookletHead letter='D' title='Duelo' fields={[{ label: 'Instrução', value: 'Mesma questão, mesmo relógio. Quanto mais fácil o robô, mais ele erra e mais demora.', full: true }]} />
      <DueloClient />
    </Booklet>
  );
}
