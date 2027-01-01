import { createUser, freshCodes, startSession, toPublic } from '@/lib/server/auth';
import { fail, json, readBody } from '@/lib/server/http';
import { clientIp, overLimit } from '@/lib/server/limits';
import { contar } from '@/lib/server/uso';
import { signupSchema } from '@/lib/validation';

export async function POST(req: Request) {
  if (overLimit(`signup:${clientIp(req)}`, 30, 60 * 60_000)) return fail('Muitas contas criadas daqui. Tente mais tarde.', 429);
  const body = await readBody(req, signupSchema);
  if (!body.ok) return body.res;
  const user = await createUser(body.data.name, body.data.email, body.data.password);
  if (user === 'taken') return fail('Já existe uma conta com esse e-mail.', 409);
  await startSession(user.id, 'user');
  contar(['contas']);
  // Shown this once. Without e-mail, they are the only way back in without the password.
  return json({ user: toPublic(user), codes: await freshCodes(user.id) }, 201);
}
