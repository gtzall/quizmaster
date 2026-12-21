import { currentUser } from '@/lib/server/auth';
import { getClass, joinClass, leaveClass, removeMember } from '@/lib/server/classes';
import { fail, json, readBody } from '@/lib/server/http';
import { clientIp, overLimit } from '@/lib/server/limits';
import { classActionSchema } from '@/lib/validation';

export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const user = await currentUser();
  if (!user) return fail('Entre na sua conta.', 401);
  if (overLimit(`class:${user.id}`, 60, 3600_000) || overLimit(`class-ip:${clientIp(req)}`, 300, 3600_000)) return fail('Muitas tentativas. Espere um pouco.', 429);
  const body = await readBody(req, classActionSchema);
  if (!body.ok) return body.res;
  const c = await getClass((await params).code);
  if (!c) return fail('Não achamos essa turma. Confira o código.', 404);
  if (body.data.action === 'join') {
    const joined = await joinClass(user.id, c);
    return typeof joined === 'string' ? fail(joined, 422) : json({ ok: true });
  }
  if (body.data.action === 'leave') {
    await leaveClass(user.id, c);
    return json({ ok: true });
  }
  return (await removeMember(user.id, c, body.data.nick)) ? json({ ok: true }) : fail('Não deu para tirar essa pessoa.', 403);
}
