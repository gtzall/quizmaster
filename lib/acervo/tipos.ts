/** The exam collection: facts about official exams and their official answer keys. No question text lives here. */

export const BANCAS = ['enem', 'provao', 'fuvest', 'unicamp', 'unesp', 'ita', 'ime', 'uerj', 'encceja'] as const;
export type BancaId = (typeof BANCAS)[number];

/** Consecutive questions of one subject, by the number printed in the booklet. */
export interface Bloco {
  nome: string;
  de: number;
  ate: number;
}

/** One printed version of the booklet, with its own order of questions. */
export interface Versao {
  nome: string;
  /** Official PDF of the booklet. Linked, never copied. */
  prova: string;
  /** Official file the key was read from. */
  gabarito: string;
  /** One sign per question, in order: a letter, `*` for annulled, `.` where the answer depends on the language chosen. */
  chave: string;
  /** Answers to the `.` questions, per language. */
  linguas?: Record<string, string>;
}

export interface Prova {
  /** Also the last part of its address. */
  id: string;
  banca: BancaId;
  /** Year in the name of the exam, which for most boards is the year of entry. */
  ano: number;
  nome: string;
  aplicacao?: string;
  /** Series of high school, for exams taken along the course. */
  serie?: 1 | 2 | 3;
  /** Number printed on the first question. */
  de: number;
  /** How many options each question has. */
  letras: 4 | 5;
  blocos: Bloco[];
  /** Official time in minutes, or null when no official page or booklet says it. */
  minutos: number | null;
  /** The official time also covers an essay or written questions. */
  comRedacao?: true;
  /** What else had to fit in the official time. The clock then only counts up. */
  dividido?: string;
  /** What the board does with an annulled question: point for everyone, or out of the count. */
  anulada: 'certa' | 'fora';
  /** Anything about the key the student should know. */
  nota?: string;
  /** Official page that lists the files. */
  pagina: string;
  versoes: Versao[];
  /** Day the key was read from the official file. */
  conferidoEm: string;
}

export const quantas = (p: Prova) => p.versoes[0].chave.length;
