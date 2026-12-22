import type { ReactNode } from 'react';

export const CAST_IDS = ['borracha', 'apontador', 'lapis', 'clipe', 'regua', 'cola', 'marca-texto', 'giz'] as const;
export type CastId = (typeof CAST_IDS)[number];

export const ROBOT_IDS = ['rabisco', 'grafite', 'nanquim'] as const;
export type RobotId = (typeof ROBOT_IDS)[number];

export type CharacterId = CastId | RobotId;

export const CHARACTER_STATES = ['idle', 'thinking', 'right', 'wrong', 'waiting', 'asleep', 'winner'] as const;
export type CharacterState = (typeof CHARACTER_STATES)[number];

/** Where the eyes point: a named side, or a vector from -1 to 1 on each axis (y grows downwards). */
export type Look = 'left' | 'right' | 'up' | 'down' | 'center' | { x: number; y: number };

export interface CastMember<Id extends CharacterId = CastId> {
  id: Id;
  /** Name in Brazilian Portuguese, ready for the interface. */
  name: string;
  /** Main flat colour, for the column in the ranking and other accents. */
  colour: string;
}

export type HandShape = 'fist' | 'open' | 'thumb' | 'point';

/** A hand target in torso space. `bend` 1 keeps the elbow away from the body, -1 tucks it in. */
export interface Hand {
  x: number;
  y: number;
  bend?: 1 | -1;
  shape?: HandShape;
  /** Where the fingers point: 0 down, 90 away from the body, 180 up. Follows the forearm when left out. */
  turn?: number;
}

/** One foot in root space: x from the centre, y above the ground is negative. */
export interface Foot {
  x: number;
  y?: number;
  /** Toe pitch in degrees, positive lifts the toe. */
  pitch?: number;
}

export type Mouth = 'flat' | 'smile' | 'frown' | 'open' | 'side';

export interface Pose {
  /** Whole figure around its feet: the way to lie down. */
  root?: { x?: number; y?: number; rot?: number };
  /** Opens the hips, for sitting. */
  spread?: number;
  /** Hips, relative to standing straight. The feet stay where they are. */
  x?: number;
  y?: number;
  lean?: number;
  skew?: number;
  sx?: number;
  sy?: number;
  hands: [Hand, Hand];
  feet: [Foot, Foot];
  /** 0 is open, 1 is shut. `tilt` above zero is stern, below zero is sorry. */
  lid?: number;
  low?: number;
  tilt?: number;
  look: [number, number];
  brow?: [number, number];
  mouth: Mouth;
  /** Transforms for the parts only this object has: a cap, a nozzle, a broken tip. */
  parts?: Record<string, string>;
  /** Names of extras that are visible in this pose. */
  show?: string[];
}

export interface EyeSpec {
  x: number;
  y: number;
  rx: number;
  ry: number;
  /** Corner radius for square robot eyes; round when left out. */
  corner?: number;
  /** Pupil size, as a share of the eye. */
  pupil?: number;
}

export type PartFn = (name: string, origin: [number, number], children: ReactNode, key?: string) => ReactNode;
export type ExtraFn = (name: string, children: ReactNode) => ReactNode;

export interface Spec {
  /** Shoulder joints, mirrored on both sides. */
  shoulder: { x: number; y: number };
  arm: [number, number];
  leg: number;
  hip: number;
  limb: number;
  foot: number;
  hand: number;
  eyes: [EyeSpec, EyeSpec];
  mouth: { x: number; y: number; w: number };
  lidColour: string;
  /** Colour of the lid line and the mouth, when ink would not show. */
  faceLine?: string;
  /** Null when something on the forehead already works as a brow. */
  brow: { dy: number; w: number; weight: number } | null;
  /** Light line around ink limbs, for a body that is ink itself. */
  keyline?: boolean;
  /** Where a worn badge sits, in torso space. */
  badge: { x: number; y: number; r: number };
  /** Portrait for small sizes, in root space: centre and half side. */
  crop: { x: number; y: number; r: number };
  poses: Record<CharacterState, Pose>;
  /** On the ground, around the feet. */
  ground?: (extra: ExtraFn) => ReactNode;
  /** Behind the limbs and the body, in torso space. */
  back?: (part: PartFn, extra: ExtraFn) => ReactNode;
  body: (part: PartFn, extra: ExtraFn) => ReactNode;
  /** Over the face, in torso space. */
  front?: (part: PartFn, extra: ExtraFn) => ReactNode;
}
