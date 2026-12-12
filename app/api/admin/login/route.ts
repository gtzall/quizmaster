import { z } from 'zod';
import { checkAdminLogin, startSession } from '@/lib/server/auth';
import { fail, json, readBody } from '@/lib/server/http';
import { clientIp, holdLogin, loginOk, takeTurn } from '@/lib/server/limits';
import { loginSchema } from '@/lib/validation';

const schema = z.object({ username: loginSchema.shape.email, password: loginSchema.shape.password });

export async function POST(req: Request) {
  const body = await readBody(req, schema);
  if (!body.ok) return body.res;
  const key = `admin-login:${clientIp(req)}`;
  const tooSoon = await holdLogin([takeTurn(key, 5)]);
  if (tooSoon) return tooSoon;
  if (!(await checkAdminLogin(body.data.username, body.data.password))) return fail('Usuário ou senha não conferem.', 401);
  loginOk(key);
  await startSession('admin', 'admin');
  return json({ ok: true });
}
