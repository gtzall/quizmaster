import { favoritosSchema } from '@/lib/favoritos';
import { currentUser } from '@/lib/server/auth';
import { favoritosDe, mudarFavoritos } from '@/lib/server/favoritos';
import { fail, json, readBody } from '@/lib/server/http';
import { overLimit } from '@/lib/server/limits';

export async function GET() {
  const user = await currentUser();
  return user ? json({ favoritos: await favoritosDe(user.id) }) : fail('Entre na sua conta.', 401);
}

/** Marks and unmarks. At sign-in it also brings what was marked in the browser. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return fail('Entre na sua conta.', 401);
  if (overLimit(`favoritos:${user.id}`, 400, 3600_000)) return fail('Espere um pouco para mudar os favoritos.', 429);
  const body = await readBody(req, favoritosSchema);
  return body.ok ? json({ favoritos: await mudarFavoritos(user.id, body.data.por, body.data.tirar) }) : body.res;
}
