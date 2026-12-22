import { Page } from '@/components/site/Page';
import { pageMeta } from '@/lib/site';
import { DesafiosClient } from './DesafiosClient';

export const metadata = pageMeta('Desafios', 'Desafie um amigo com as mesmas questões do ENEM, por link, ou enfrente um dos três robôs do site.', '/desafios');

export default function DesafiosPage() {
  return (
    <Page title='Desafios' lead='As mesmas questões para os dois. Cada um responde na hora que puder.'>
      <DesafiosClient />
    </Page>
  );
}
