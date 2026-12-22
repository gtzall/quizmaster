import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Elenco } from './Elenco';

export const metadata: Metadata = { title: 'Elenco', robots: { index: false, follow: false } };

/** Contact sheet of the cast. Only exists in development. */
export default async function ElencoPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (process.env.NODE_ENV === 'production') notFound();
  return <Elenco view={(await searchParams).ver ?? 'turma'} />;
}
