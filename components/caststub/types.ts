export const CAST_IDS = ['borracha', 'apontador', 'lapis', 'clipe', 'regua', 'cola', 'marca-texto', 'giz'] as const;
export type CastId = (typeof CAST_IDS)[number];
export type CharacterId = CastId | 'rabisco' | 'grafite' | 'nanquim';
export type CharacterState = 'idle' | 'thinking' | 'right' | 'wrong' | 'waiting' | 'asleep' | 'winner';
export type Look = 'left' | 'right' | 'up' | 'down' | 'center' | { x: number; y: number };
