import { CLASS_NAMES } from '@/lib/game/classes';
import { currentUser } from '@/lib/server/auth';
import { createClass } from '@/lib/server/classes';
import { fail, json, readBody } from '@/lib/server/http';
import { overLimit } from '@/lib/server/limits';
import { newClassSchema } from '@/lib/validation';

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return fail('Entre na sua conta para criar uma turma.', 401);
  if (overLimit(`class-new:${user.id}`, 10, 24 * 3600_000)) return fail('Você já criou turmas demais hoje.', 429);
  const body = await readBody(req, newClassSchema);
  if (!body.ok) return body.res;
  const made = await createClass(user.id, body.data.name);
  return typeof made === 'string' ? fail(made, 422) : json({ code: made.code, name: CLASS_NAMES[made.name] }, 201);
}
