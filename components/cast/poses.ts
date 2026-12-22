import type { CharacterState, Pose, Spec } from './types';

export type Frame = Omit<Spec, 'poses'>;
export type Tweaks = Partial<Record<CharacterState, Partial<Pose>>>;

/**
 * The common grammar of the seven states, sized to one body. Each character
 * then overrides what makes the state its own.
 */
function buildPoses({ shoulder: { x: X, y: Y }, arm, leg, hip, mouth }: Frame, own: Tweaks): Record<CharacterState, Pose> {
  const R = arm[0] + arm[1];
  const base: Record<CharacterState, Pose> = {
    // Weight on one leg, a hand on the hip, watching the neighbour.
    idle: {
      hands: [
        { x: -X + 1, y: Y + R * 0.5 },
        { x: X + 8, y: Math.min(Y + R * 0.93, 2) },
      ],
      feet: [{ x: -hip - 3 }, { x: hip + 3 }],
      x: -2,
      lean: -2,
      lid: 0.16,
      look: [0.9, 0.05],
      brow: [0, 0],
      mouth: 'side',
    },
    // Hand on the chin, the other arm holding the elbow, eyes on the ceiling.
    thinking: {
      hands: [
        { x: X * 0.25, y: Math.min(Y + R * 0.62, -6) },
        { x: mouth.x + 9, y: mouth.y + 17 },
      ],
      feet: [{ x: -hip - 4 }, { x: hip + 9 }],
      x: -5,
      lean: -5,
      lid: 0.1,
      look: [-0.55, -1],
      brow: [-3, -8],
      mouth: 'side',
    },
    // One knee up and a fist in the air.
    right: {
      hands: [
        { x: -X - 6, y: Y + R * 0.42 },
        { x: X + 13, y: Y - R * 0.88 },
      ],
      feet: [{ x: -hip }, { x: hip + 13, y: -leg * 0.55, pitch: 14 }],
      y: -3,
      x: -2,
      lean: 7,
      sx: 0.97,
      sy: 1.04,
      low: 0.34,
      look: [0.75, -0.6],
      brow: [-5, -4],
      mouth: 'smile',
    },
    // Everything hangs.
    wrong: {
      hands: [
        { x: -X * 0.8, y: Math.min(Y + R * 0.98, leg * 0.5), bend: -1, shape: 'open' },
        { x: X * 0.8 + 6, y: Math.min(Y + R * 0.98, leg * 0.5), bend: -1, shape: 'open' },
      ],
      feet: [{ x: -hip + 2 }, { x: hip - 2 }],
      y: leg * 0.2,
      lean: 5,
      sx: 1.05,
      sy: 0.93,
      lid: 0.44,
      tilt: -14,
      look: [-0.7, 0.75],
      brow: [2, -16],
      mouth: 'frown',
    },
    // Arms crossed, one foot tapping, eyes on the clock.
    waiting: {
      hands: [
        { x: X * 0.45, y: Y + R * 0.4 },
        { x: -X * 0.4, y: Y + R * 0.5 },
      ],
      feet: [{ x: -hip - 2 }, { x: hip + 10 }],
      x: -4,
      lean: -4,
      lid: 0.5,
      look: [1, -0.35],
      brow: [2, 0],
      mouth: 'flat',
    },
    // Sat down on the spot, legs out.
    asleep: {
      hands: [
        { x: -X - 5, y: Math.min(Y + R * 0.9, -2) },
        { x: X + 5, y: Math.min(Y + R * 0.9, -2) },
      ],
      feet: [
        { x: -hip - leg * 0.85, pitch: 50 },
        { x: hip + leg * 0.85, pitch: 50 },
      ],
      y: leg - 5,
      lean: 7,
      spread: 5,
      sx: 1.03,
      sy: 0.96,
      lid: 1,
      low: 0.55,
      look: [0, 0.4],
      brow: [4, -6],
      mouth: 'flat',
    },
    // Wide stance, the paper up high for everybody to see.
    winner: {
      hands: [
        { x: -X + 1, y: Y + R * 0.5 },
        { x: X + 14, y: Y - R * 0.8 },
      ],
      feet: [{ x: -hip - 9 }, { x: hip + 9 }],
      y: 2,
      lean: -5,
      sy: 1.03,
      lid: 0.12,
      low: 0.32,
      look: [1, -0.4],
      brow: [-6, -6],
      mouth: 'smile',
    },
  };
  for (const state of Object.keys(own) as CharacterState[]) Object.assign(base[state], own[state]);
  return base;
}

export const makeSpec = (frame: Frame, own: Tweaks): Spec => ({ ...frame, poses: buildPoses(frame, own) });
