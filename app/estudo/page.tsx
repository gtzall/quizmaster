import { fetchEnemYears } from '@/lib/questions/enem';
import { pageMeta } from '@/lib/site';
import { EstudoClient } from './EstudoClient';

export const metadata = pageMeta('Modo estudo', 'Questões do ENEM sem relógio: escolha o ano e a área, responda no seu tempo e veja o gabarito com a fonte.', '/estudo');

export default async function EstudoPage() {
  const years = await fetchEnemYears();
  return (
    <div className='wrap'>
      <header className='page-head'>
        <h1>Modo estudo</h1>
        <p>Sem relógio. Abra uma prova, tente, veja o gabarito e volte quantas vezes quiser.</p>
      </header>
      <EstudoClient years={years} />
    </div>
  );
}
