export const CAST_IDS = [
  'bruxa',
  'nerd',
  'estilosa',
  'skatista',
  'gotica',
  'caramelo',
  'pombo',
  'descolado',
] as const;
export type CastId = (typeof CAST_IDS)[number];

export const ROBOT_IDS = ['tilt', 'chip', 'tita'] as const;
export type RobotId = (typeof ROBOT_IDS)[number];

export type CharacterId = CastId | RobotId;
export const DEFAULT_LOOK: CastId = 'bruxa';

export const CHARACTER_STATES = [
  'idle',
  'thinking',
  'waiting',
  'right',
  'wrong',
  'asleep',
  'winner',
  'shy',
] as const;
export type CharacterState = (typeof CHARACTER_STATES)[number];

/** Where the eyes point, from -1 to 1 on each axis. y grows downwards. */
export interface Look {
  x: number;
  y: number;
}

export const isCast = (id: unknown): id is CastId =>
  (CAST_IDS as readonly unknown[]).includes(id);
/** Records saved with a character that no longer exists get the default one. */
export const toCast = (id: unknown): CastId => (isCast(id) ? id : DEFAULT_LOOK);
export const toCharacter = (id: unknown): CharacterId =>
  (ROBOT_IDS as readonly unknown[]).includes(id) ? (id as RobotId) : toCast(id);
