import type { CharacterId } from '@/components/cast/types';
import { NIVEIS, type Nivel } from '../questions/nivel';
import type { Area } from '../questions/types';
import { caminho, type Feita, type Ficha } from './folha';

/** Order of the subjects while there is no result to go by: exact sciences first. */
const ORDEM = ['Matemática', 'Física', 'Química', 'Português', 'Inglês'];
/** Place of an exam that is about one subject only. */
export const ordemDaMateria = (p: Ficha) => (p.blocos.length === 1 ? (ORDEM.indexOf(p.blocos[0].nome) + 1 || 9) : 0);

/** Area of the ENEM where each subject of the boards is trained. What mixes two areas is left out. */
const NA_AREA: Record<string, Area> = {
  Matemática: 'matematica',
  Física: 'ciencias-natureza',
  Química: 'ciencias-natureza',
  Biologia: 'ciencias-natureza',
  'Ciências da Natureza': 'ciencias-natureza',
  'Ciências Naturais': 'ciencias-natureza',
  Português: 'linguagens',
  Inglês: 'linguagens',
  Linguagens: 'linguagens',
  'Língua Portuguesa': 'linguagens',
  'Língua estrangeira': 'linguagens',
  'Ciências Humanas': 'ciencias-humanas',
  Geografia: 'ciencias-humanas',
  História: 'ciencias-humanas',
  'História e Geografia': 'ciencias-humanas',
};
const DA_AREA: Record<string, string> = { matematica: 'Matemática', linguagens: 'Linguagens', 'ciencias-natureza': 'Ciências da Natureza', 'ciencias-humanas': 'Ciências Humanas' };

export interface Erros {
  nome: string;
  /** Marked wrong. A blank is not a mistake: it says nothing about what the person knows. */
  erros: number;
  /** Answered. */
  total: number;
  brancos: number;
}
/** Fewer answers than this say nothing about a subject. */
const MINIMO = 5;

/** Mistakes by subject, the worst first: from the sheets handed in and from the rounds with ENEM questions. */
export function errosPorMateria(feitas: readonly Feita[], provas: readonly Ficha[], porArea: Record<string, { correct: number; total: number; blank?: number }> = {}): Erros[] {
  const m = new Map<string, Erros>();
  const somar = (nome: string, faltaram: number, todas: number, brancos: number) => {
    const x = m.get(nome) ?? { nome, erros: 0, total: 0, brancos: 0 };
    m.set(nome, { nome, erros: x.erros + faltaram - brancos, total: x.total + todas - brancos, brancos: x.brancos + brancos });
  };
  for (const f of feitas)
    for (const b of provas.find(p => p.id === f.prova)?.blocos ?? []) {
      const aqui = (l: number[] = []) => l.filter(n => n >= b.de && n <= b.ate).length;
      if (NA_AREA[b.nome]) somar(b.nome, aqui(f.erradas), b.ate - b.de + 1, aqui(f.vazias));
    }
  for (const [a, v] of Object.entries(porArea)) if (DA_AREA[a]) somar(DA_AREA[a], v.total - v.correct, v.total, v.blank ?? 0);
  return [...m.values()].filter(x => x.total >= MINIMO).sort((a, b) => b.erros / b.total - a.erros / a.total || b.total - a.total);
}

export interface Meta {
  id: string;
  nome: string;
  quem: CharacterId;
  linha: string;
  /** Areas of the ENEM trained for the base, in turn. */
  areas: Area[];
  /** Where the training starts. */
  desde: Nivel;
  serve: (p: Ficha) => boolean;
}

const TODAS: Area[] = ['matematica', 'linguagens', 'ciencias-natureza', 'ciencias-humanas'];
const EXATAS: Area[] = ['matematica', 'ciencias-natureza'];

export const METAS: Meta[] = [
  { id: 'enem', nome: 'ENEM', quem: 'skatista', linha: 'As quatro áreas, com uma prova por semana.', areas: TODAS, desde: 'facil', serve: p => p.banca === 'enem' && !p.aplicacao },
  { id: 'ita', nome: 'Quero ITA', quem: 'bruxa', linha: 'Exatas primeiro, com as provas do ITA até a mais nova.', areas: EXATAS, desde: 'dificil', serve: p => p.banca === 'ita' },
  { id: 'ime', nome: 'Quero IME', quem: 'caramelo', linha: 'Exatas primeiro, com as objetivas e as provas de línguas.', areas: EXATAS, desde: 'dificil', serve: p => p.banca === 'ime' },
  { id: 'fuvest', nome: 'Quero Fuvest', quem: 'estilosa', linha: 'A primeira fase, ano a ano.', areas: TODAS, desde: 'media', serve: p => p.banca === 'fuvest' },
  { id: 'unicamp', nome: 'Quero Unicamp', quem: 'gotica', linha: 'A primeira fase, ano a ano.', areas: TODAS, desde: 'media', serve: p => p.banca === 'unicamp' },
  { id: 'uerj', nome: 'Quero UERJ', quem: 'descolado', linha: 'Os exames de qualificação, na ordem.', areas: TODAS, desde: 'media', serve: p => p.banca === 'uerj' },
  { id: 'encceja', nome: 'ENCCEJA, ensino médio', quem: 'pombo', linha: 'As quatro provas do ensino médio, uma por semana.', areas: TODAS, desde: 'facil', serve: p => p.banca === 'encceja' && p.nome.startsWith('Ensino Médio') },
  ...([1, 2, 3] as const).map((n): Meta => ({ id: `provao-${n}`, nome: `Provão, ${n}ª série`, quem: 'nerd', linha: `As provas da ${n}ª série, dia 1 e dia 2.`, areas: TODAS, desde: n === 3 ? 'media' : 'facil', serve: p => p.banca === 'provao' && p.serie === n })),
];

export interface Tarefa {
  texto: string;
  href: string;
  /** Exam of the collection, so the plan can show it as done. */
  prova?: string;
  /** Area of a training, for the same reason. */
  area?: Area;
  revisao?: boolean;
}
export interface Semana {
  n: number;
  tarefas: Tarefa[];
}

const AREA: Record<string, string> = { matematica: 'Matemática', linguagens: 'Linguagens', 'ciencias-natureza': 'Natureza', 'ciencias-humanas': 'Humanas' };
const NOME: Record<Nivel, string> = { facil: 'fáceis', media: 'médias', dificil: 'difíceis', 'muito-dificil': 'muito difíceis' };

/**
 * One exam a week, oldest first, so the newest is closest to the real day. With fewer exams than weeks they
 * are spread out, and the weeks between them get a second training. The last week only goes over mistakes.
 * With results, the subjects with most mistakes come first and come back more often.
 */
export function montar(meta: Meta, semanas: number, provas: Ficha[], erros: Erros[] = []): Semana[] {
  const uteis = semanas - 1;
  // Within a year, the exam of the subject with most mistakes comes first. One with no result keeps its usual place after them.
  const lugar = (p: Ficha) => {
    const i = p.blocos.length === 1 ? erros.findIndex(e => e.nome === p.blocos[0].nome) : -1;
    return i < 0 ? 100 + ordemDaMateria(p) : i;
  };
  const taxa = (a: Area) => {
    const dela = erros.filter(e => NA_AREA[e.nome] === a);
    return dela.reduce((n, e) => n + e.erros, 0) / Math.max(1, dela.reduce((n, e) => n + e.total, 0));
  };
  // The weakest area comes back every other week; the rest take turns between.
  const areas = [...meta.areas].sort((a, b) => taxa(b) - taxa(a));
  const daVez = (s: number) => (taxa(areas[0]) === 0 ? meta.areas[s % meta.areas.length] : s % 2 ? areas[1 + (((s - 1) / 2) % (areas.length - 1))] : areas[0]);
  // Same year: day 1 before day 2, first phase before the second.
  const ordem = (a: Ficha, b: Ficha) => lugar(a) - lugar(b) || a.nome.localeCompare(b.nome, 'pt-BR');
  const dela = provas
    .filter(meta.serve)
    .sort((a, b) => b.ano - a.ano || ordem(a, b))
    .slice(0, uteis)
    .sort((a, b) => a.ano - b.ano || ordem(a, b));
  const inicio = NIVEIS.indexOf(meta.desde);
  return Array.from({ length: semanas }, (_, s) => {
    if (s === uteis)
      return {
        n: semanas,
        tarefas: [
          { texto: 'Rever o que ainda está na revisão, sem prova nova', href: '/revisao', revisao: true },
          { texto: 'Voltar nas provas feitas e refazer só as que faltaram', href: '/provas?situacao=feita' },
        ],
      };
    const nivel = NIVEIS[Math.min(NIVEIS.length - 1, inicio + Math.floor((s / uteis) * (NIVEIS.length - inicio)))];
    const treino = (k: number): Tarefa => {
      const area = daVez(s + k);
      return { texto: `Dez questões ${NOME[nivel]} de ${AREA[area]}`, href: `/treino/nivel?nivel=${nivel}&area=${area}`, area };
    };
    // Exam number k falls in this week when the running share crosses it, counted from the end.
    const ate = (w: number) => dela.length - Math.floor(((uteis - w) * dela.length) / uteis);
    const p = ate(s + 1) > ate(s) ? dela[ate(s + 1) - 1] : null;
    return {
      n: s + 1,
      tarefas: [
        treino(0),
        p ? { texto: `${p.ano}, ${p.nome}, com o relógio`, href: caminho(p.id), prova: p.id } : treino(1),
        { texto: 'Refazer as que você errou na semana', href: '/revisao', revisao: true },
      ],
    };
  });
}

const DIA = 86_400_000;
const emDias = (dia: string) => Date.parse(`${dia}T00:00:00Z`) / DIA;
/** A day and so many days after it, both as 2026-12-24. */
export const maisDias = (dia: string, n: number) => new Date((emDias(dia) + n) * DIA).toISOString().slice(0, 10);
/** The day on the clock of whoever is studying. */
export const diaDe = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Week of the plan, from zero. Below zero it has not started, from `semanas` on it is over. */
export const semanaDe = (desde: string, dia: string) => Math.floor((emDias(dia) - emDias(desde)) / 7);

/** What a round in the history says about a plan. */
export interface Rodada {
  label: string;
  at: string;
  byArea?: Record<string, { total: number; blank?: number }>;
}
const DEZ = 10;

/** Which tasks of each week are done. An exam counts whenever it was handed in; training and review only in the days of their own week. */
export function cumpridas(semanas: readonly Semana[], desde: string | null, provas: ReadonlySet<string>, rodadas: readonly Rodada[]): boolean[][] {
  return semanas.map((semana, i) => {
    const dela = desde ? rodadas.filter(r => semanaDe(desde, diaDe(new Date(r.at))) === i) : [];
    return semana.tarefas.map(t => {
      if (t.prova) return provas.has(t.prova);
      if (t.revisao) return dela.some(r => r.label.startsWith('Revisão'));
      return !!t.area && dela.reduce((n, r) => n + (r.byArea?.[t.area!] ? r.byArea[t.area!].total - (r.byArea[t.area!].blank ?? 0) : 0), 0) >= DEZ;
    });
  });
}
