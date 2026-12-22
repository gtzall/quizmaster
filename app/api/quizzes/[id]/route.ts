import { currentUser, isAdmin } from '@/lib/server/auth';
import { fail, json, readBody } from '@/lib/server/http';
import { getPlayer } from '@/lib/server/players';
import { canView, deleteQuiz, getQuiz, saveQuiz } from '@/lib/server/quizzes';
import { quizInputSchema } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const quiz = await getQuiz((await params).id);
  const user = await currentUser();
  if (!quiz || !canView(quiz, { userId: user?.id ?? null, admin: await isAdmin() })) return fail('Quiz não encontrado.', 404);
  const owner = quiz.ownerId === user?.id;
  return json({ quiz: owner ? quiz : { ...quiz, ownerId: undefined }, owner });
}

export async function PUT(req: Request, { params }: Ctx) {
  const user = await currentUser();
  if (!user) return fail('Entre na sua conta.', 401);
  const quiz = await getQuiz((await params).id);
  // Same 404 for "missing" and "not yours" so ids cannot be probed.
  if (!quiz || quiz.ownerId !== user.id) return fail('Quiz não encontrado.', 404);
  const body = await readBody(req, quizInputSchema);
  if (!body.ok) return body.res;
  const saved = await saveQuiz(body.data, { id: user.id, nick: (await getPlayer(user.id)).nick }, quiz);
  return json({ quiz: saved });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const user = await currentUser();
  const admin = await isAdmin();
  const quiz = await getQuiz((await params).id);
  if (!quiz || (!admin && quiz.ownerId !== user?.id)) return fail('Quiz não encontrado.', 404);
  await deleteQuiz(quiz);
  return json({ ok: true });
}
