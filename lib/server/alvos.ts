import { caminho } from '../acervo/folha';
import { tituloDe } from '../acervo/pagina';
import { provaDe } from '../acervo/provas';
import type { Question } from '../questions/types';
import type { Grupo } from './avisos';
import { questionsById } from './questions';
import { getQuiz, quizToQuestions } from './quizzes';

/** What a report is about, in words, for the owner's screen. */
export interface AvisoNaTela extends Grupo {
  nome: string;
  /** Page of the exam or of the quiz. A question opens on the screen itself. */
  href?: string;
}

/** "user-<id of the quiz>-<number>" */
const doQuiz = (id: string) => (id.startsWith('user-') ? { quiz: id.slice(5, 21), i: Number(id.slice(22)) } : null);

async function nomeDe(alvo: string): Promise<Pick<AvisoNaTela, 'nome' | 'href'>> {
  const id = alvo.slice(alvo.indexOf(':') + 1);
  if (alvo.startsWith('prova:')) {
    const p = provaDe(id);
    return p ? { nome: tituloDe(p), href: caminho(id) } : { nome: id };
  }
  const u = doQuiz(id);
  if (u) return { nome: `Quiz ${(await getQuiz(u.quiz))?.title ?? 'apagado'}, questão ${u.i + 1}`, href: `/quizzes/${u.quiz}` };
  const [fonte, a, b, lingua] = id.split('-');
  return { nome: fonte === 'local' ? `Questão nossa, ${a}` : `ENEM ${a}, questão ${b}${lingua ? ', inglês' : ''}` };
}

export const comNome = (grupos: Grupo[]): Promise<AvisoNaTela[]> => Promise.all(grupos.map(async g => ({ ...g, ...(await nomeDe(g.alvo)) })));

/** With its key. Only the owner's route may call it. */
export async function questaoDoAviso(id: string): Promise<Question | null> {
  const u = doQuiz(id);
  if (!u) return (await questionsById([id]))[0] ?? null;
  const q = await getQuiz(u.quiz);
  return q ? (quizToQuestions(q)[u.i] ?? null) : null;
}
