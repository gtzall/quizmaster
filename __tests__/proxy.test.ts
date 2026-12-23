import type { NextRequest } from 'next/server';
import { proxy } from '@/proxy';
import { firstIssue, quizInputSchema, signupSchema } from '@/lib/validation';

const call = (method: string, origin?: string) =>
  proxy(new Request('http://quiz.test/api/quizzes/x', { method, headers: { host: 'quiz.test', ...(origin ? { origin } : {}) } }) as NextRequest);

describe('writes from other origins', () => {
  it('blocks another site, a sibling subdomain and a null origin', () => {
    for (const origin of ['https://evil.test', 'http://other.quiz.test', 'null']) expect(call('DELETE', origin)?.status).toBe(403);
  });
  it('lets our own pages, reads and non-browser calls through', () => {
    expect(call('DELETE', 'http://quiz.test')).toBeUndefined();
    expect(call('GET', 'https://evil.test')).toBeUndefined();
    expect(call('POST')).toBeUndefined();
  });
});

describe('form messages', () => {
  const message = (r: ReturnType<typeof signupSchema.safeParse> | ReturnType<typeof quizInputSchema.safeParse>) => (r.success ? '' : firstIssue(r.error));
  it('says what to do, in Portuguese', () => {
    expect(message(signupSchema.safeParse({ name: 'Ana', email: 'a@a.com', password: 'abc' }))).toBe('Senha: use pelo menos 8 caracteres');
    const question = { prompt: 'Qual?', alternatives: ['a', ''], correct: 0 };
    expect(message(quizInputSchema.safeParse({ title: 'Um quiz', subject: 'História', questions: [question, question, question] }))).toBe('Questão 1, alternativas: escreva pelo menos duas');
  });
  it('keeps the marked answer when boxes before it are blank, and refuses a blank or missing mark', () => {
    const quiz = (alternatives: string[], correct: number) => {
      const q = { prompt: 'Qual é a capital?', alternatives, correct };
      return quizInputSchema.safeParse({ title: 'Um quiz', subject: 'Geografia', questions: [q, q, q] });
    };
    const keyOf = (alternatives: string[], correct: number) => {
      const { alternatives: a, correct: c } = quiz(alternatives, correct).data!.questions[0];
      return a[c];
    };
    expect(keyOf(['', 'Rio', 'Brasília', 'Recife'], 2)).toBe('Brasília');
    expect(keyOf([' ', 'Rio', '', 'Brasília'], 3)).toBe('Brasília');
    expect(keyOf(['Brasília', '', 'Rio', ''], 0)).toBe('Brasília');
    expect(message(quiz(['Rio', '', 'Recife', ''], 1))).toBe('Questão 1, resposta certa: a alternativa B, marcada como certa, está em branco. Escreva o texto dela ou marque outra');
    expect(message(quiz(['Rio', 'Recife'], -1))).toBe('Questão 1, resposta certa: marque qual alternativa é a certa');
    expect(message(quiz(['Rio', 'Recife'], 4))).toBe('Questão 1, resposta certa: marque qual alternativa é a certa');
    expect(message(quiz(['Rio', '', 'rio'], 0))).toBe('Questão 1, alternativas: há duas iguais');
  });
});
