import { currentUser } from '@/lib/server/auth';
import { classesOf } from '@/lib/server/classes';
import { fail, json, readBody } from '@/lib/server/http';
import { overLimit } from '@/lib/server/limits';
import { getPlayer, ownView, saveProfile } from '@/lib/server/players';
import { signQuizzes } from '@/lib/server/quizzes';
import { profileSchema } from '@/lib/validation';

export async function GET() {
  const user = await currentUser();
  if (!user) return fail('Entre na sua conta.', 401);
  const player = await getPlayer(user.id);
  return json({ me: ownView(player), classes: await classesOf(player) });
}

export async function PUT(req: Request) {
  const user = await currentUser();
  if (!user) return fail('Entre na sua conta.', 401);
  if (overLimit(`profile:${user.id}`, 60, 3600_000)) return fail('Muitas mudanças seguidas. Espere um pouco.', 429);
  const body = await readBody(req, profileSchema);
  if (!body.ok) return body.res;
  const saved = await saveProfile(user, body.data);
  if (typeof saved === 'string') return fail(saved, 422);
  if (body.data.nick !== undefined) await signQuizzes(user.id, saved.nick);
  return json({ me: ownView(saved) });
}
