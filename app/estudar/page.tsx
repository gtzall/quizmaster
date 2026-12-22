import { pageMeta } from '@/lib/site';
import { EstudarClient } from './EstudarClient';

export const metadata = pageMeta('Estudar', 'O que revisar hoje, o que treinar e as provas do ENEM de 2009 a 2023.', '/estudar');

export default function EstudarPage() {
  return <EstudarClient />;
}
