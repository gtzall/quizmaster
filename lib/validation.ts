import { z } from 'zod';
import { DEFAULT_LOOK } from '@/components/cast/types';
import { LETTERS } from '@/lib/questions/types';
import { senhaFraca } from '@/lib/senha';

z.config(z.locales.ptBR());

const text = (min: number, max: number) => z.string().trim().min(min).max(max);

const newPassword = z.string().min(8).max(200);
/** Refuses a password that falls to the first guesses. */
const forte = <T extends { password: string }>(sobre: (d: T) => string[]) => (d: T, ctx: z.RefinementCtx) => {
  const message = senhaFraca(d.password, sobre(d));
  if (message) ctx.addIssue({ code: 'custom', path: ['password'], message });
};

export const signupSchema = z
  .object({
    name: text(2, 60),
    email: z.string().trim().toLowerCase().max(160).pipe(z.email()),
    password: newPassword,
    /** Asked for only while the test is closed. */
    convite: z.string().trim().max(80).default(''),
  })
  .superRefine(forte(d => [d.name, d.email]));

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(160),
  password: z.string().min(1).max(200),
});

export const passwordSchema = loginSchema.pick({ password: true });

export const recoverSchema = z.object({ email: loginSchema.shape.email, code: z.string().trim().min(1).max(40), password: newPassword }).superRefine(forte(d => [d.email]));

export const adminSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._-]{3,32}$/),
  password: z.string().min(12).max(200),
  /** ADMIN_SETUP_CODE, asked for once. */
  code: z.string().max(200).default(''),
}).superRefine(forte(d => [d.username]));

/** Blank boxes are dropped here, for the editor and the server alike, and the marked answer moves with them. */
export const quizQuestionSchema = z
  .object({
    prompt: text(5, 600),
    alternatives: z.array(z.string().trim().max(200)).max(5),
    /** -1 while nothing is marked. */
    correct: z.number().int().min(-1).max(4),
    explanation: z.string().trim().max(600).optional().default(''),
  })
  .transform((q, ctx) => {
    const filled = q.alternatives.filter(Boolean);
    const say = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
    if (filled.length < 2) say('alternatives', 'escreva pelo menos duas');
    else if (q.alternatives[q.correct] === undefined) say('correct', 'marque qual alternativa é a certa');
    else if (!q.alternatives[q.correct]) say('correct', `a alternativa ${LETTERS[q.correct]}, marcada como certa, está em branco. Escreva o texto dela ou marque outra`);
    else if (new Set(filled.map(a => a.toLowerCase())).size < filled.length) say('alternatives', 'há duas iguais');
    return { ...q, alternatives: filled, correct: q.alternatives.slice(0, q.correct).filter(Boolean).length };
  });

export const VISIBILITIES = ['private', 'link', 'public'] as const;
export type Visibility = (typeof VISIBILITIES)[number];

export const quizInputSchema = z.object({
  title: text(3, 90),
  description: z.string().trim().max(300).optional().default(''),
  subject: text(2, 40),
  visibility: z.enum(VISIBILITIES).default('private'),
  questions: z.array(quizQuestionSchema).min(3).max(40),
});
export type QuizInput = z.infer<typeof quizInputSchema>;

export const MODES = ['prova', 'treino', 'estudo', 'duelo', 'quiz'] as const;
export type Mode = (typeof MODES)[number];

const areaStats = z.object({
  correct: z.number().int().min(0).max(200),
  total: z.number().int().min(1).max(200),
  blank: z.number().int().min(0).max(200).optional(),
});

export const attemptSchema = z
  .object({
    id: z.string().regex(/^[A-Za-z0-9_-]{6,40}$/),
    mode: z.enum(MODES),
    label: text(1, 120),
    total: z.number().int().min(1).max(200),
    correct: z.number().int().min(0).max(200),
    durationMs: z
      .number()
      .int()
      .min(0)
      .max(1000 * 60 * 60 * 8),
    at: z.iso.datetime(),
    byArea: z.record(z.string().max(40), areaStats).optional(),
    outcome: z.enum(['win', 'loss', 'draw']).optional(),
  })
  .refine(a => a.correct <= a.total, { message: 'correct > total' });
export type Attempt = z.infer<typeof attemptSchema>;

export const mergeSchema = z.object({
  attempts: z.array(attemptSchema).max(300),
});

const FIELD: Record<string, string> = {
  title: 'Título',
  subject: 'Matéria',
  description: 'Descrição',
  prompt: 'enunciado',
  alternatives: 'alternativas',
  explanation: 'explicação',
  correct: 'resposta certa',
  passos: 'Passos',
  erradas: 'Motivos',
  name: 'Nome',
  email: 'E-mail',
  password: 'Senha',
  username: 'Usuário',
  code: 'Código',
  texto: 'Texto',
};

/** First zod issue as a short Portuguese message, e.g. "Questão 2, enunciado: ...". */
export function firstIssue(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return 'Dados inválidos';
  const parts: string[] = [];
  for (let i = 0; i < issue.path.length; i++) {
    const p = issue.path[i];
    if (p === 'questions' && typeof issue.path[i + 1] === 'number') {
      parts.push(`Questão ${Number(issue.path[++i]) + 1}`);
    } else if (typeof p === 'string' && FIELD[p]) parts.push(FIELD[p]);
  }
  let message = issue.message;
  if (issue.code === 'too_small' && issue.origin === 'string') message = issue.minimum === 1 ? 'preencha este campo' : `use pelo menos ${issue.minimum} caracteres`;
  if (issue.code === 'too_big' && issue.origin === 'string') message = `use no máximo ${issue.maximum} caracteres`;
  return parts.length ? `${parts.join(', ')}: ${message}` : message;
}

const ticket = z.string().min(20).max(60_000);
const choice = z.number().int().min(0).max(9).nullable();

export const checkSchema = z.object({ ticket, index: z.number().int().min(0).max(89), choice, timeMs: z.number().min(0).max(86_400_000).default(0) });

/** What a browser may say about a finished round. There is no field for a score. */
export const finishSchema = z.object({
  ticket,
  receipts: z.array(z.string().max(80)).max(90).default([]),
  /** Only read for an exam, which is corrected at the end. */
  answers: z.array(choice).max(90).default([]),
  look: z.string().max(20).default(DEFAULT_LOOK),
});
export type FinishInput = z.infer<typeof finishSchema>;

export const challengeSchema = z.object({ ticket, proof: z.string().max(140), look: z.string().max(20).default(DEFAULT_LOOK) });

const written = { passos: z.array(text(1, 700)).min(1).max(8), erradas: z.partialRecord(z.enum(LETTERS), text(10, 500)) };
export const explanationSchema = z.object({
  id: z.string().max(40),
  change: z.discriminatedUnion('action', [
    z.object({ action: z.literal('read'), seen: z.object(written) }),
    z.object({ action: z.literal('edit'), ...written }),
    z.object({ action: z.enum(['unread', 'hide', 'show', 'restore', 'mine']) }),
  ]),
});

export const profileSchema = z.object({
  nick: z.string().max(40).optional(),
  look: z.string().max(20).optional(),
  worn: z.string().max(40).nullable().optional(),
  open: z.boolean().optional(),
});

export const newClassSchema = z.object({ name: z.number().int().min(0).max(50) });
export const classActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('join') }),
  z.object({ action: z.literal('leave') }),
  z.object({ action: z.literal('remove'), nick: z.string().max(40) }),
]);
export const reactionSchema = z.object({ reply: z.string().regex(/^[A-Za-z0-9_-]{16}$/), reaction: z.number().int().min(0).max(3) });

const slip = z.object({
  area: z.enum(['linguagens', 'ciencias-humanas', 'ciencias-natureza', 'matematica', 'geral']),
  topic: z.string().max(30).optional(),
  due: z.iso.date(),
  step: z.number().int().min(0).max(2),
  why: z.number().int().min(0).max(3).optional(),
});
export const notebookSchema = z.union([
  z.object({ id: z.string().max(40), why: z.number().int().min(0).max(3) }),
  z.object({ slips: z.record(z.string().max(40), slip).refine(s => Object.keys(s).length <= 300) }),
]);
