import { AREA_LABEL, ENEM_AREAS } from './types';

export const AREA_OPTIONS = [
  { value: 'todas', label: 'Todas as áreas' },
  ...ENEM_AREAS.map(a => ({ value: a as string, label: AREA_LABEL[a] })),
];

export const yearOptions = (years: number[]) => years.map(y => ({ value: String(y), label: String(y) }));
