import { betaFechado, conviteVale } from '@/lib/server/beta';
import { createUser, freshCodes, startSession, toPublic } from '@/lib/server/auth';
import { fail, json, readBody } from '@/lib/server/http';
import { clientIp, countFailure, holdLogin, loginOk, overLimit, takeTurn, tooManyFailures } from '@/lib/server/limits';
import { contar } from '@/lib/server/uso';
import { signupSchema } from '@/lib/validation';

/** The refusal while the test is closed and the code is not right, or null. */
async function semConvite(ip: string, convite: string): Promise<Response | null> {
  if (!betaFechado()) return null;
  if (!convite) return fail('O site está em teste fechado. Para criar a conta, falta o código do convite.', 403);
  // The count is of this address only, so nobody can shut the door for the others.
  const chave = `convite:${ip}`;
  const espera = (await holdLogin([takeTurn(chave, 10)])) ?? (await tooManyFailures(chave, ip));
  if (espera) return espera;
  if (conviteVale(convite)) {
    loginOk(chave, true);
    return null;
  }
  await countFailure(chave, ip);
  return fail('Esse convite não vale. Confira o código com quem chamou você.', 403);
}

export async function POST(req: Request) {
  if (overLimit(`signup:${clientIp(req)}`, 30, 60 * 60_000)) return fail('Muitas contas criadas daqui. Tente mais tarde.', 429);
  const body = await readBody(req, signupSchema);
  if (!body.ok) return body.res;
  const recusa = await semConvite(clientIp(req), body.data.convite);
  if (recusa) return recusa;
  const user = await createUser(body.data.name, body.data.email, body.data.password);
  if (user === 'taken') return fail('Já existe uma conta com esse e-mail.', 409);
  await startSession(user.id, 'user');
  contar(['contas']);
  // Shown this once. Without e-mail, they are the only way back in without the password.
  return json({ user: toPublic(user), codes: await freshCodes(user.id) }, 201);
}
