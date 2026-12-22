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
  { id: 'primeira-prova', name: 'Primeira prova', rule: 'Termine uma prova inteira, da primeira à última questão.' },
  { id: 'semana-inteira', name: 'Semana inteira', rule: 'Responda pelo menos uma questão por dia, sete dias seguidos.' },
  { id: 'virada', name: 'Virada', rule: 'Erre três questões de uma matéria e depois acerte cinco seguidas nela.' },
  { id: 'venceu-nanquim', name: 'Venceu o Nanquim', rule: 'Ganhe um duelo contra o Nanquim, o robô mais difícil.' },
  { id: 'dez-seguidas', name: 'Ponta fina', rule: 'Acerte dez questões seguidas, sem errar nenhuma no meio.' },
  { id: 'leu-a-explicacao', name: 'Foi entender', rule: 'Abra a explicação de vinte questões que você errou.' },
  { id: 'quatro-areas', name: 'Quatro áreas', rule: 'Estude as quatro áreas do ENEM na mesma semana.' },
  { id: 'no-tempo', name: 'No tempo', rule: 'Entregue uma prova completa antes de o relógio zerar.' },
  { id: 'antes-da-aula', name: 'Antes da aula', rule: 'Responda dez questões antes das sete da manhã.' },
  { id: 'turma-junta', name: 'Turma junta', rule: 'Estude na mesma semana que outras três pessoas da sua turma.' },
];
