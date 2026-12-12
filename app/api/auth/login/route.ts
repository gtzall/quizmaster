import { checkLogin, startSession, toPublic } from '@/lib/server/auth';
import { fail, json, readBody } from '@/lib/server/http';
import { clientIp, holdLogin, loginOk, takeTurn } from '@/lib/server/limits';
import { loginSchema } from '@/lib/validation';

export async function POST(req: Request) {
  const body = await readBody(req, loginSchema);
  if (!body.ok) return body.res;
  const ip = clientIp(req);
  // Per address and account, so strangers failing elsewhere never hold the owner back.
  const account = `login:${ip}:${body.data.email}`;
  const address = `login-ip:${ip}`;
  const tooSoon = await holdLogin([takeTurn(account, 8), takeTurn(address, 60)]);
  if (tooSoon) return tooSoon;
  const user = await checkLogin(body.data.email, body.data.password);
  if (!user) return fail('E-mail ou senha não conferem.', 401);
  loginOk(account);
  loginOk(address, true);
  await startSession(user.id, 'user');
  return json({ user: toPublic(user) });
}
