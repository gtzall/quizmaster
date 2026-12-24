import { pageMeta } from '@/lib/site';
import { Offline } from './Offline';

export const metadata = { ...pageMeta('Sem internet', 'O que abre no QuizMaster sem conexão.', '/offline'), robots: { index: false } };

export default function OfflinePage() {
  return <Offline />;
}
