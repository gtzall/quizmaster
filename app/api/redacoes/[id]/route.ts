import { currentUser } from '@/lib/server/auth';
import { fail, json } from '@/lib/server/http';
import { apagarRedacao, redacoesDe } from '@/lib/server/redacoes';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const user = await currentUser();
  if (!user) return fail('Entre na sua conta.', 401);
  const { id } = await params;
  // The same answer for one that is gone and one of someone else, so ids cannot be probed.
  return json({ guardada: (await redacoesDe(user.id)).find(g => g.redacao.id === id) ?? null });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const user = await currentUser();
  if (!user) return fail('Entre na sua conta.', 401);
  await apagarRedacao(user.id, (await params).id);
  return json({ ok: true });
}
