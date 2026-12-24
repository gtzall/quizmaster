import { feitasSchema } from '@/lib/acervo/entrada';
import { currentUser } from '@/lib/server/auth';
import { folhasDe, guardar } from '@/lib/server/folhas';
import { fail, json, readBody } from '@/lib/server/http';

export async function GET() {
  const user = await currentUser();
  return user ? json({ feitas: await folhasDe(user.id) }) : fail('Entre na sua conta.', 401);
}

/** What was done in this browser before signing in. It is only the person's own history: no one else sees it. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return fail('Entre na sua conta.', 401);
  const body = await readBody(req, feitasSchema);
  return body.ok ? json({ feitas: await guardar(user.id, body.data.feitas) }) : body.res;
}
