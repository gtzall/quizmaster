import { adminExists, createAdmin, startSession } from '@/lib/server/auth';
import { sameSecret } from '@/lib/server/crypto';
import { fail, json, readBody } from '@/lib/server/http';
import { clientIp, overLimit } from '@/lib/server/limits';
import { adminSchema } from '@/lib/validation';

export async function POST(req: Request) {
  if (overLimit(`admin-setup:${clientIp(req)}`, 20, 15 * 60_000)) return fail('Muitas tentativas.', 429);
  const expected = process.env.ADMIN_SETUP_CODE;
  if (!expected && process.env.NODE_ENV === 'production') return fail('Falta configurar ADMIN_SETUP_CODE no servidor.', 503);
  if (await adminExists()) return fail('O administrador já foi criado.', 403);
  const body = await readBody(req, adminSchema);
  if (!body.ok) return body.res;
  if (expected && !sameSecret(body.data.code, expected)) return fail('Código de instalação incorreto.', 403);
  if (!(await createAdmin(body.data.username, body.data.password))) return fail('O administrador já foi criado.', 403);
  await startSession('admin', 'admin');
  return json({ ok: true }, 201);
}
