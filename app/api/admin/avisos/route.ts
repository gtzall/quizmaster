import { z } from 'zod';
import { QUESTAO } from '@/lib/avisos';
import { questaoDoAviso } from '@/lib/server/alvos';
import { isAdmin } from '@/lib/server/auth';
import { ACOES, mudarAviso } from '@/lib/server/avisos';
import { fail, json, readBody } from '@/lib/server/http';
import { mudarRecado } from '@/lib/server/recados';

const FORA = 'Sua entrada venceu. Entre de novo em /admin.';
const schema = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('aviso'), id: z.string().regex(/^(questao|prova):[A-Za-z0-9_-]{3,60}$/), acao: z.enum(ACOES) }),
  z.strictObject({ tipo: z.literal('recado'), id: z.string().regex(/^[A-Za-z0-9_-]{16}$/), acao: z.enum(ACOES) }),
]);

export async function POST(req: Request) {
  if (!(await isAdmin())) return fail(FORA, 401);
  const body = await readBody(req, schema);
  if (!body.ok) return body.res;
  const { tipo, id, acao } = body.data;
  return (await (tipo === 'aviso' ? mudarAviso : mudarRecado)(id, acao)) ? json({ ok: true }) : fail('Isso não está mais aqui. Recarregue a página.', 404);
}

/** One reported question, with its key, to compare with what was said about it. */
export async function GET(req: Request) {
  if (!(await isAdmin())) return fail(FORA, 401);
  const id = new URL(req.url).searchParams.get('questao') ?? '';
  const questao = QUESTAO.test(id) ? await questaoDoAviso(id) : null;
  return questao ? json({ questao }) : fail('Não achamos essa questão.', 404);
}
