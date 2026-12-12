import { adminExists, createAdmin, startSession } from '@/lib/server/auth';
import { fail, json, readBody } from '@/lib/server/http';
import { clientIp, overLimit } from '@/lib/server/limits';
import { adminSchema } from '@/lib/validation';

export async function POST(req: Request) {
  if (overLimit(`admin-setup:${clientIp(req)}`, 20, 15 * 60_000)) return fail('Muitas tentativas.', 429);
  if (await adminExists()) return fail('O administrador já foi criado.', 403);
  const body = await readBody(req, adminSchema);
  if (!body.ok) return body.res;
  if (!(await createAdmin(body.data.username, body.data.password))) return fail('O administrador já foi criado.', 403);
  await startSession('admin', 'admin');
  return json({ ok: true }, 201);
}
