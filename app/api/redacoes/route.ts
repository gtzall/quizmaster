import { guardarSchema } from '@/lib/redacao/entrada';
import { currentUser } from '@/lib/server/auth';
import { fail, json, readBody } from '@/lib/server/http';
import { overLimit } from '@/lib/server/limits';
import { guardarRedacao, MAX_REDACOES, redacoesDe } from '@/lib/server/redacoes';

/** The person's own essays. There is no way to ask for someone else's, not even for the administrator. */
export async function GET() {
  const user = await currentUser();
  return user ? json({ redacoes: await redacoesDe(user.id) }) : fail('Entre na sua conta.', 401);
}

/** Saves one, by itself while the student writes. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return fail('Entre na sua conta.', 401);
  if (overLimit(`redacoes:${user.id}`, 1500, 3600_000)) return fail('Muitas gravações seguidas. O texto está neste aparelho e vai para a conta daqui a pouco.', 429);
  const body = await readBody(req, guardarSchema);
  if (!body.ok) return body.res;
  const r = await guardarRedacao(user.id, body.data.redacao, body.data.base);
  return 'cheio' in r ? fail(`A conta guarda até ${MAX_REDACOES} redações. Apague uma antiga para esta caber.`, 409) : json(r);
}
