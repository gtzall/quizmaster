import { pageMeta } from '@/lib/site';
import { ComecarClient } from './ComecarClient';

export const metadata = { ...pageMeta('Começar', 'Escolha quem você é na turma e responda a primeira questão.', '/comecar'), robots: { index: false } };

export default function ComecarPage() {
  return <ComecarClient />;
}
