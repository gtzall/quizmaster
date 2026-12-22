import { pageMeta } from '@/lib/site';

export const metadata = { ...pageMeta('Nova senha', 'Use um dos códigos de recuperação para escolher uma senha nova.', '/recuperar'), robots: { index: false } };

/** The form lives in the layout, which stays in place between the three pages. */
export default function RecuperarPage() {
  return null;
}
