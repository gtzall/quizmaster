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
    expect(message(quizInputSchema.safeParse({ title: 'Um quiz', subject: 'História', questions: [question, question, question] }))).toBe('Questão 1, alternativas: preencha este campo');
  });
});
