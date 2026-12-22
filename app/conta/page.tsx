import { AccountClient } from '@/components/account/AccountClient';
import { pageMeta } from '@/lib/site';

export const metadata = { ...pageMeta('Você', 'Seu personagem, suas conquistas, o acerto por área e o histórico.', '/conta'), robots: { index: false } };

export default function ContaPage() {
  return <AccountClient />;
}
