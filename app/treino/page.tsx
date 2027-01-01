import { pageMeta } from '@/lib/site';
import { TreinoClient } from './TreinoClient';

export const metadata = pageMeta('Treino rápido', 'Dez questões do ENEM com correção na hora. Escolha a área ou o assunto e treine em poucos minutos.', '/treino');

/** With the round already asked for in the address, the choices are not shown nor their pictures downloaded while the scripts come. */
const ABRE = `if(/[?&](ja|assunto)=/.test(location.search))document.documentElement.setAttribute('data-abrindo','')`;

export default function TreinoPage() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: ABRE }} />
      <TreinoClient />
    </>
  );
}
