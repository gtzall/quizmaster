import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Badge, BADGES, CAST, Character, CHARACTER_STATES, isCast, ROBOTS, type CharacterState } from '@/components/cast';

export const metadata: Metadata = { title: 'Elenco', robots: { index: false, follow: false } };

/** Contact sheet of the cast. Only exists in development. */
export default async function ElencoPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (process.env.NODE_ENV === 'production') notFound();
  const q = await searchParams;
  const state = (CHARACTER_STATES as readonly string[]).includes(q.estado ?? '') ? (q.estado as CharacterState) : 'idle';
  const all = [...CAST, ...ROBOTS];
  const one = all.filter(c => c.id === q.quem || (!q.quem && (q.robos ? !isCast(c.id) : true)));
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 40, padding: 40, justifyContent: 'center' }}>
      {q.figuras
        ? BADGES.flatMap(b => [<Badge key={b.id} id={b.id} size={170} />, <Badge key={`${b.id}x`} id={b.id} size={90} locked />])
        : q.quem
          ? one.flatMap(c => CHARACTER_STATES.map(st => <Character key={c.id + st} id={c.id} state={st} size={Number(q.w ?? 230)} />))
          : one.map(c => <Character key={c.id} id={c.id} state={state} size={Number(q.w ?? 230)} follow />)}
    </div>
  );
}
