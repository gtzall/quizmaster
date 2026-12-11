import { z } from 'zod';
import { isAdmin } from '@/lib/server/auth';
import { fail, json, readBody } from '@/lib/server/http';
import { deleteQuiz, getQuiz, setStatus, summarise } from '@/lib/server/quizzes';

const schema = z.object({ action: z.enum(['approve', 'reject', 'remove']) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return fail('Acesso restrito.', 401);
  const body = await readBody(req, schema);
  if (!body.ok) return body.res;
  const quiz = await getQuiz((await params).id);
  if (!quiz) return fail('Quiz não encontrado.', 404);
  if (body.data.action === 'remove') {
    await deleteQuiz(quiz);
    return json({ ok: true });
  }
  if (quiz.visibility !== 'public') return fail('Só quizzes públicos passam pela moderação.', 409);
  const next = await setStatus(quiz, body.data.action === 'approve' ? 'approved' : 'rejected');
  return json({ quiz: summarise(next) });
}
