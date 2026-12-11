import { checkAdminLogin, clientIp, rateLimited, startSession } from '@/lib/server/auth';
import { fail, json, readBody } from '@/lib/server/http';
import { loginSchema } from '@/lib/validation';
import { z } from 'zod';

const schema = z.object({ username: loginSchema.shape.email, password: loginSchema.shape.password });

export async function POST(req: Request) {
  if (rateLimited(`admin-login:${clientIp(req)}`, 5)) return fail('Muitas tentativas. Espere 15 minutos.', 429);
  const body = await readBody(req, schema);
  if (!body.ok) return body.res;
  if (!(await checkAdminLogin(body.data.username, body.data.password))) return fail('Usuário ou senha não conferem.', 401);
  await startSession('admin', 'admin');
  return json({ ok: true });
}
