import { currentUser } from '@/lib/server/auth';
import { fail, json } from '@/lib/server/http';
import { listByOwner, summarise } from '@/lib/server/quizzes';

export async function GET() {
  const user = await currentUser();
  if (!user) return fail('Entre na sua conta.', 401);
  return json({ quizzes: (await listByOwner(user.id)).map(summarise) });
}
