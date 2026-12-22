import type { CastMember, RobotId } from './types';

/** The class. Plain data, safe to read on the server. */
export const CAST: readonly CastMember[] = [
  { id: 'borracha', name: 'Borracha', colour: '#e9573f' },
  { id: 'apontador', name: 'Apontador', colour: '#ff8d2e' },
  { id: 'lapis', name: 'Lápis', colour: '#178055' },
  { id: 'clipe', name: 'Clipe', colour: '#7c62d6' },
  { id: 'regua', name: 'Régua', colour: '#f7c46c' },
  { id: 'cola', name: 'Cola', colour: '#12a08f' },
  { id: 'marca-texto', name: 'Marca-texto', colour: '#d3f531' },
  { id: 'giz', name: 'Giz', colour: '#bfe2f6' },
];

export const ROBOTS: readonly CastMember<RobotId>[] = [
  { id: 'rabisco', name: 'Rabisco', colour: '#fefefd' },
  { id: 'grafite', name: 'Grafite', colour: '#b9bfc3' },
  { id: 'nanquim', name: 'Nanquim', colour: '#121211' },
];

export const BADGE_IDS = [
  'primeira-prova',
  'semana-inteira',
  'virada',
  'venceu-nanquim',
  'dez-seguidas',
  'leu-a-explicacao',
  'quatro-areas',
  'no-tempo',
  'antes-da-aula',
  'turma-junta',
] as const;
export type BadgeId = (typeof BADGE_IDS)[number];

export interface BadgeInfo {
  id: BadgeId;
  name: string;
  /** What to do to earn it, in one plain sentence. */
  rule: string;
}

export const BADGES: readonly BadgeInfo[] = [
  { id: 'primeira-prova', name: 'Primeira prova', rule: 'Entregue uma prova de dez questões ou mais, sem deixar nenhuma em branco.' },
  { id: 'semana-inteira', name: 'Semana inteira', rule: 'Responda pelo menos uma questão por dia, sete dias seguidos.' },
  { id: 'virada', name: 'Virada', rule: 'Fique abaixo da metade numa área e depois volte nela com 70% de acerto.' },
  { id: 'venceu-nanquim', name: 'Venceu o Nanquim', rule: 'Ganhe um duelo contra o Nanquim, o robô mais difícil.' },
  { id: 'dez-seguidas', name: 'Ponta fina', rule: 'Acerte dez questões seguidas na mesma rodada.' },
  { id: 'leu-a-explicacao', name: 'Foi entender', rule: 'Acerte na revisão dez questões que você tinha errado.' },
  { id: 'quatro-areas', name: 'Quatro áreas', rule: 'Estude as quatro áreas do ENEM na mesma semana.' },
  { id: 'no-tempo', name: 'No tempo', rule: 'Entregue uma prova de 45 questões ou mais, toda marcada, antes de o relógio zerar.' },
  { id: 'antes-da-aula', name: 'Antes da aula', rule: 'Faça dez questões entre as cinco e as sete da manhã.' },
  { id: 'turma-junta', name: 'Turma junta', rule: 'Mande um desafio e receba a resposta de um amigo.' },
];
