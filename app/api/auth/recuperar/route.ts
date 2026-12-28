import { resetPassword, startSession, toPublic } from '@/lib/server/auth';
import { fail, json, readBody } from '@/lib/server/http';
import { clientIp, countFailure, holdLogin, loginOk, takeTurn, tooManyFailures } from '@/lib/server/limits';
import { recoverSchema } from '@/lib/validation';

/** A new password in exchange for one of the codes given at sign-up. */
export async function POST(req: Request) {
  const body = await readBody(req, recoverSchema);
  if (!body.ok) return body.res;
  const ip = clientIp(req);
  const account = `recover:${ip}:${body.data.email}`;
  const tooSoon = (await holdLogin([takeTurn(account, 5), takeTurn(`login-ip:${ip}`, 60)])) ?? (await tooManyFailures(`recuperar:${body.data.email}`, ip));
  if (tooSoon) return tooSoon;
  const user = await resetPassword(body.data.email, body.data.code, body.data.password);
  // Same words for an unknown e-mail, so nobody finds out who has an account.
  if (!user) {
    await countFailure(`recuperar:${body.data.email}`, ip);
    return fail('E-mail e código não conferem. Cada código só funciona uma vez.', 401);
  }
  loginOk(account);
  loginOk(`login-ip:${ip}`, true);
  await startSession(user.id, 'user');
  return json({ user: toPublic(user), left: user.codes?.length ?? 0 });
}
