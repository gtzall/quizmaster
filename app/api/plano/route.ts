import { currentUser } from '@/lib/server/auth';
import { fail, json, readBody } from '@/lib/server/http';
import { overLimit } from '@/lib/server/limits';
import { juntarPlano, planoDe, planoSchema } from '@/lib/server/plano';
import { SEM_HORA } from '@/lib/plano';

export async function GET() {
  const user = await currentUser();
  return user ? json((await planoDe(user.id)) ?? { plano: null, em: SEM_HORA }) : fail('Entre na sua conta.', 401);
}

/** Begins, changes or stops. At sign-in it also brings the plan that was in the browser. Says which one stayed. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return fail('Entre na sua conta.', 401);
  if (overLimit(`plano:${user.id}`, 60, 3600_000)) return fail('Espere um pouco para mudar o plano.', 429);
  const body = await readBody(req, planoSchema);
  return body.ok ? json(await juntarPlano(user.id, body.data)) : body.res;
}
