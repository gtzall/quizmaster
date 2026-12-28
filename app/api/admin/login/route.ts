import { z } from 'zod';
import { checkAdminLogin, startSession } from '@/lib/server/auth';
import { fail, json, readBody } from '@/lib/server/http';
import { clientIp, countFailure, holdLogin, loginOk, takeTurn, tooManyFailures } from '@/lib/server/limits';
import { loginSchema } from '@/lib/validation';

const schema = z.object({ username: loginSchema.shape.email, password: loginSchema.shape.password });

export async function POST(req: Request) {
  const body = await readBody(req, schema);
  if (!body.ok) return body.res;
  const ip = clientIp(req);
  const key = `admin-login:${ip}`;
  const tooSoon = (await holdLogin([takeTurn(key, 5)])) ?? (await tooManyFailures('admin', ip));
  if (tooSoon) return tooSoon;
  if (!(await checkAdminLogin(body.data.username, body.data.password))) {
    await countFailure('admin', ip);
    return fail('Usuário ou senha não conferem.', 401);
  }
  loginOk(key);
  await startSession('admin', 'admin');
  return json({ ok: true });
}
