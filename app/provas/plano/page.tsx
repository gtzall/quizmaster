import { PlanoClient } from '@/components/provas/PlanoClient';
import { Page } from '@/components/site/Page';
import { fichaDe } from '@/lib/acervo/folha';
import { PROVAS } from '@/lib/acervo/provas';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('Plano de estudo', 'Escolha a meta e o prazo: cada semana tem uma prova oficial, um treino por nível e a revisão do que você errou.', '/provas/plano');

export default function PlanoPage() {
  return (
    <Page title='Plano de estudo' lead='Diga a meta e o tempo que tem. Cada semana vem com uma prova, um treino e a revisão.'>
      <PlanoClient provas={PROVAS.map(fichaDe)} />
    </Page>
  );
}
