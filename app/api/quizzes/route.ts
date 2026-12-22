import { currentUser } from '@/lib/server/auth';
import { fail, json, readBody } from '@/lib/server/http';
import { getPlayer } from '@/lib/server/players';
import { listApproved, saveQuiz, summarise } from '@/lib/server/quizzes';
import { quizInputSchema } from '@/lib/validation';

export async function GET() {
  return json({ quizzes: (await listApproved()).map(summarise) });
}

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return fail('Entre na sua conta para criar quizzes.', 401);
  const body = await readBody(req, quizInputSchema);
  if (!body.ok) return body.res;
  const quiz = await saveQuiz(body.data, { id: user.id, nick: (await getPlayer(user.id)).nick });
  return json({ quiz: summarise(quiz) }, 201);
}
