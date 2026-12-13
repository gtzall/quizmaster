import type { Difficulty } from '@/lib/game/bot';

export type Mood = 'pensa' | 'marcou' | 'acertou' | 'errou';

const HEAD: Record<Difficulty, string> = {
  // Rabisco is drawn in a hurry, Grafite with a steady hand, Nanquim with a ruler.
  facil: 'M9 18c4-3 9-1 15-3s11 0 16 1c2 8-1 14 1 23-9 3-19 0-31 2-2-8 1-15-1-23Zm16-4c-1-3 2-5 0-9',
  medio: 'M12 15h25q5 0 5 5v16q0 5-5 5H12q-5 0-5-5V20q0-5 5-5Zm12 0V6',
  dificil: 'M7 14h35v28H7Zm17 0V5m-9 9V9m19 5V9',
};
const EYES: Record<Mood, string> = {
  pensa: 'M15 22v1M33 22v1',
  marcou: 'M13 25h5M31 25h5',
  acertou: 'M13 26q3-5 6 0M30 26q3-5 6 0',
  errou: 'M13 22l5 5M18 22l-5 5M31 22l5 5M36 22l-5 5',
};
const MOUTH: Record<Mood, string> = { pensa: 'M20 34h9', marcou: 'M18 34h13', acertou: 'M17 32q7 7 15 0', errou: 'M17 36q7-6 15 0' };

/** The rival, in black ink. The face changes with what is going on. */
export function RobotFace({ who, mood = 'pensa', size = 46 }: { who: Difficulty; mood?: Mood; size?: number }) {
  return (
    <svg viewBox='0 0 49 46' width={size} height={(size * 46) / 49} fill='none' stroke='currentColor' strokeWidth={who === 'dificil' ? 3.4 : who === 'medio' ? 2.6 : 1.9} strokeLinecap='round' strokeLinejoin='round' aria-hidden='true' style={{ flex: 'none' }}>
      <path d={HEAD[who]} />
      <path d={EYES[mood]} strokeWidth={3.6} />
      <path d={MOUTH[mood]} />
    </svg>
  );
}
