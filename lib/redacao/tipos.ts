/** An official ENEM essay theme, word for word as in the booklet. The supporting texts stay there. */
export interface Tema {
  id: string;
  ano: number;
  /** Null for the regular exam. */
  aplicacao: string | null;
  tema: string;
  /** Exams of the collection that had this essay. */
  provas: string[];
  /** Official booklet and the page of that file where the essay is. */
  url: string;
  pagina: number;
  lidoEm: string;
}

export interface Plano {
  tese: string;
  arg1: string;
  arg2: string;
  proposta: string;
}
export type Estado = 'escrevendo' | 'revisando' | 'feita';

/** One essay of one person. Nobody else ever receives it. */
export interface Redacao {
  id: string;
  tema: string;
  modo: 'tela' | 'papel';
  estado: Estado;
  plano: Plano;
  texto: string;
  /** Lines counted by hand, for the ones written on paper. */
  linhasNoPapel: number | null;
  /** Characters that fit in one handwritten line of this student. */
  letra: number;
  /** Minutes the clock counts down from. Null counts up, 0 has no clock. */
  limite: number | null;
  /** Time spent writing. */
  ms: number;
  criada: number;
  /** Last change. Grows with every change, so two copies can be told apart. */
  mudada: number;
  /** What the student ticked in the review: questions and reasons for a zero. */
  sim: string[];
  /** Points of each competency, given by the student. */
  notas: (number | null)[];
  /** The version this one rewrites. */
  de: string | null;
  /** The exam it was written in. */
  prova: string | null;
}
