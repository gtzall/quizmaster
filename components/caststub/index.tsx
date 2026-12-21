import { CAST_IDS, type CastId, type CharacterId, type CharacterState, type Look } from './types';

export * from './types';
const COLOURS = ['#f2a7a0', '#d64b3c', '#f0b52e', '#8fa3ad', '#7cc3a2', '#f4f1e6', '#e6e04a', '#ffffff'];
const NAMES = ['Borracha', 'Apontador', 'Lápis', 'Clipe', 'Régua', 'Cola', 'Marca-texto', 'Giz'];
export const CAST = CAST_IDS.map((id, i) => ({ id: id as CastId, name: NAMES[i], colour: COLOURS[i] }));
export const BADGES: { id: string; name: string; rule: string }[] = [];

/** Temporary stand-in until components/cast arrives. */
export function Character({ id, state = 'idle', look = 'right', size = 96, label }: { id: CharacterId; state?: CharacterState; look?: Look; size?: number; worn?: string | null; label?: string }) {
  const dx = typeof look === 'object' ? look.x * 4 : look === 'left' ? -4 : look === 'right' ? 4 : 0;
  const dy = typeof look === 'object' ? look.y * 4 : look === 'up' ? -4 : look === 'down' ? 4 : 0;
  return (
    <svg viewBox='0 0 100 100' width={size} height={size} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} data-state={state}>
      <rect x='16' y='10' width='68' height='90' rx='10' fill={CAST.find(c => c.id === id)?.colour ?? '#555'} stroke='#121211' strokeWidth='3' />
      <ellipse cx='36' cy='40' rx='13' ry='15' fill='#fff' stroke='#121211' strokeWidth='3' />
      <ellipse cx='64' cy='40' rx='13' ry='15' fill='#fff' stroke='#121211' strokeWidth='3' />
      <circle cx={36 + dx} cy={40 + dy} r='6' />
      <circle cx={64 + dx} cy={40 + dy} r='6' />
    </svg>
  );
}
export function Badge({ id, locked = false, size = 96 }: { id: string; locked?: boolean; size?: number }) {
  return <svg viewBox='0 0 100 100' width={size} height={size} aria-hidden='true'><circle cx='50' cy='50' r='44' fill={locked ? '#c9c9c4' : '#ffcb05'} stroke='#121211' strokeWidth='3' strokeDasharray={locked ? '6 5' : undefined} /><text x='50' y='56' fontSize='13' textAnchor='middle'>{id.slice(0, 9)}</text></svg>;
}
