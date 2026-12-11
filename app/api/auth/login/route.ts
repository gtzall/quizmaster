import { checkLogin, clientIp, rateLimited, resetLimit, startSession, toPublic } from '@/lib/server/auth';
import { fail, json, readBody } from '@/lib/server/http';
import { loginSchema } from '@/lib/validation';

export async function POST(req: Request) {
  const body = await readBody(req, loginSchema);
  if (!body.ok) return body.res;
  if (rateLimited(`login-ip:${clientIp(req)}`, 30) || rateLimited(`login:${body.data.email}`)) {
    return fail('Muitas tentativas. Espere 15 minutos.', 429);
  }
  const user = await checkLogin(body.data.email, body.data.password);
  if (!user) return fail('E-mail ou senha não conferem.', 401);
  resetLimit(`login:${body.data.email}`);
  await startSession(user.id, 'user');
  return json({ user: toPublic(user) });
}
