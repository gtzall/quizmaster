import { currentUser, freshCodes } from '@/lib/server/auth';
import { fail, json, readBody } from '@/lib/server/http';
import { samePerson } from '@/lib/server/limits';
import { passwordSchema } from '@/lib/validation';

/** New recovery codes. The old ones stop working. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return fail('Entre na sua conta.', 401);
  const body = await readBody(req, passwordSchema);
  if (!body.ok) return body.res;
  const no = await samePerson(req, user, body.data.password);
  if (no) return no;
  return json({ codes: await freshCodes(user.id) });
}
