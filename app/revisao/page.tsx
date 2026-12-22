import { pageMeta } from '@/lib/site';
import { RevisaoClient } from './RevisaoClient';

export const metadata = { ...pageMeta('Revisão', 'As questões que você errou voltam no dia certo, até ficarem fáceis.', '/revisao'), robots: { index: false } };

export default function RevisaoPage() {
  return <RevisaoClient />;
}
