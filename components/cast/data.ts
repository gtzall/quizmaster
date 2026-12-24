import type { CastId, CharacterId, RobotId } from './types';

export interface CastMember<Id extends CharacterId = CharacterId> {
  id: Id;
  name: string;
  /** Colour of the column and of everything that belongs to this person. */
  colour: string;
}

/** The class. Plain data, safe to read on the server. */
export const CAST: readonly CastMember<CastId>[] = [
  { id: 'bruxa', name: 'Gata bruxa', colour: '#8b6cf2' },
  { id: 'nerd', name: 'Nerd', colour: '#35b98f' },
  { id: 'estilosa', name: 'Estilosa', colour: '#ff6a4d' },
  { id: 'skatista', name: 'Skatista', colour: '#4a86ff' },
  { id: 'gotica', name: 'Gótica', colour: '#e0455a' },
  { id: 'caramelo', name: 'Caramelo', colour: '#f09a4e' },
  { id: 'pombo', name: 'Pombo', colour: '#8d9bbb' },
  { id: 'descolado', name: 'Descolado', colour: '#2fc4bb' },
];

export const ROBOTS: readonly CastMember<RobotId>[] = [
  { id: 'tilt', name: 'Tilt', colour: '#6fb9e6' },
  { id: 'chip', name: 'Chip', colour: '#86c440' },
  { id: 'tita', name: 'Titã', colour: '#6a6480' },
];

const COLOUR = Object.fromEntries([...CAST, ...ROBOTS].map(c => [c.id, c.colour])) as Record<CharacterId, string>;
export const colourOf = (id: CharacterId) => COLOUR[id];

/** The ids are stored with each person, so they stay even when a name changes. */
export const BADGE_IDS = [
  'dez-seguidas',
  'primeira-prova',
  'semana-inteira',
  'turma-junta',
  'quatro-areas',
  'venceu-nanquim',
  'leu-a-explicacao',
  'virada',
  'no-tempo',
  'antes-da-aula',
] as const;
export type BadgeId = (typeof BADGE_IDS)[number];

export type PatchShape = 'flor' | 'gota' | 'escudo' | 'pedra' | 'arco';

/** What a medal is made of. It says how it is lit, how it turns and how it is made. */
export type Material = 'feltro' | 'cera' | 'esmalte' | 'vidro' | 'aco';

export interface BadgeInfo {
  id: BadgeId;
  name: string;
  /** What to do to earn it, in one plain sentence. */
  rule: string;
  who: CharacterId;
  shape: PatchShape;
  colour: string;
  material: Material;
}

export const BADGES: readonly BadgeInfo[] = [
  { id: 'dez-seguidas', name: 'Sem pressa', rule: 'Dez questões seguidas sem errar, na mesma rodada.', who: 'caramelo', shape: 'flor', colour: '#ff8a3d', material: 'esmalte' },
  { id: 'primeira-prova', name: 'Primeira prova', rule: 'Uma prova de dez questões ou mais, sem nenhuma em branco.', who: 'bruxa', shape: 'gota', colour: '#4a8dff', material: 'feltro' },
  { id: 'semana-inteira', name: 'Semana inteira', rule: 'Pelo menos uma questão por dia, sete dias seguidos.', who: 'estilosa', shape: 'escudo', colour: '#19c3a6', material: 'vidro' },
  { id: 'turma-junta', name: 'Turma junta', rule: 'Mande um desafio e receba a resposta de um amigo.', who: 'pombo', shape: 'pedra', colour: '#d9503f', material: 'cera' },
  { id: 'quatro-areas', name: 'Quatro áreas', rule: 'Acerte nas quatro áreas do ENEM na mesma semana.', who: 'descolado', shape: 'arco', colour: '#a78bfa', material: 'esmalte' },
  { id: 'venceu-nanquim', name: 'Venceu o Titã', rule: 'Ganhe um duelo contra o Titã, o robô mais difícil.', who: 'tita', shape: 'flor', colour: '#ff5a46', material: 'aco' },
  { id: 'leu-a-explicacao', name: 'Foi entender', rule: 'Acerte na revisão dez questões que você tinha errado.', who: 'nerd', shape: 'gota', colour: '#2f9f86', material: 'cera' },
  { id: 'virada', name: 'Virada', rule: 'Fique abaixo da metade numa área e volte nela com 70% de acerto.', who: 'skatista', shape: 'escudo', colour: '#ff8f74', material: 'vidro' },
  { id: 'no-tempo', name: 'No tempo', rule: 'Uma prova de 45 questões ou mais, toda marcada, antes de o relógio zerar.', who: 'chip', shape: 'pedra', colour: '#4a86ff', material: 'aco' },
  { id: 'antes-da-aula', name: 'Antes da aula', rule: 'Dez questões entre as cinco e as sete da manhã.', who: 'gotica', shape: 'arco', colour: '#f2a3ad', material: 'feltro' },
];
export const badgeById = (id: string | null | undefined) => BADGES.find(b => b.id === id);
