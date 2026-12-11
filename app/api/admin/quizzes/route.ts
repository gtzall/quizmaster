import { isAdmin } from '@/lib/server/auth';
import { fail, json } from '@/lib/server/http';
import { listApproved, listPending } from '@/lib/server/quizzes';

export async function GET() {
  if (!(await isAdmin())) return fail('Acesso restrito.', 401);
  const [pending, approved] = await Promise.all([listPending(), listApproved()]);
  return json({ pending, approved });
}
