import { computeStats } from '@/lib/game/stats';
import { currentUser } from '@/lib/server/auth';
import { fail, json, readBody } from '@/lib/server/http';
import { addAttempts, getHistory } from '@/lib/server/progress';
import { mergeSchema } from '@/lib/validation';

export async function GET() {
  const user = await currentUser();
  if (!user) return fail('Entre na sua conta.', 401);
  const attempts = await getHistory(user.id);
  return json({ attempts, stats: computeStats(attempts) });
}

/** Saves one or more attempts. Also used to merge guest progress after login. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return fail('Entre na sua conta.', 401);
  const body = await readBody(req, mergeSchema);
  if (!body.ok) return body.res;
  const attempts = await addAttempts(user.id, body.data.attempts);
  return json({ saved: body.data.attempts.length, total: attempts.length });
}
