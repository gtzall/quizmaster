import { fetchEnemYears } from '@/lib/questions/enem';
import { pageMeta } from '@/lib/site';
import { ProvaClient } from './ProvaClient';

export const metadata = pageMeta('Prova ENEM', 'Simulado com questões reais do ENEM, cronometrado no ritmo da prova e com resultado por área.', '/prova');

export default async function ProvaPage() {
  const years = await fetchEnemYears();
  return (
    <div className='wrap'>
      <header className='page-head'>
        <h1>Prova ENEM</h1>
        <p>Questões reais, relógio correndo e cartão-resposta. O resultado sai por área, como no boletim.</p>
      </header>
      <ProvaClient years={years} />
    </div>
  );
}
