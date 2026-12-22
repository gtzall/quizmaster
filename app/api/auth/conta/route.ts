import { currentUser, endSession } from '@/lib/server/auth';
import { fail, json, readBody } from '@/lib/server/http';
import { deleteAccount, everythingOf } from '@/lib/server/leave';
import { samePerson } from '@/lib/server/limits';
import { passwordSchema } from '@/lib/validation';

/** Everything kept about whoever is signed in, as a file. */
export async function GET() {
  const user = await currentUser();
  if (!user) return fail('Entre na sua conta.', 401);
  return new Response(JSON.stringify(await everythingOf(user), null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': 'attachment; filename="quizmaster-meus-dados.json"', 'Cache-Control': 'no-store' },
  });
}

/** Deletes the account for good. Asks for the password again, because an open session may be someone else's hands. */
export async function DELETE(req: Request) {
  const user = await currentUser();
  if (!user) return fail('Entre na sua conta.', 401);
  const body = await readBody(req, passwordSchema);
  if (!body.ok) return body.res;
  const no = await samePerson(req, user, body.data.password);
  if (no) return no;
  await deleteAccount(user);
  await endSession('user');
  return json({ ok: true });
}
