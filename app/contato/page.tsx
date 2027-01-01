import { ContatoClient } from '@/components/contato/ContatoClient';
import { Page } from '@/components/site/Page';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('Contato', 'Mande uma sugestão, conte um problema ou peça algo sobre os seus dados. Não precisa de conta.', '/contato');

export default function ContatoPage() {
  return (
    <Page narrow title='Manda um recado' lead='Sugestão, problema ou pedido sobre os seus dados. Não precisa de conta.'>
      <ContatoClient />
    </Page>
  );
}
