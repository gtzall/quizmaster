import { questaoSchema } from '@/lib/favoritos';
import { fail, json } from '@/lib/server/http';
import { clientIp, overLimit } from '@/lib/server/limits';
import { questionsById } from '@/lib/server/questions';

/** One question to read before answering. The key stays here: only a round says it. */
export async function GET(req: Request) {
  if (overLimit(`questao:${clientIp(req)}`, 300, 3600_000)) return fail('Espere um pouco e tente de novo.', 429);
  const id = questaoSchema.safeParse(new URL(req.url).searchParams.get('id'));
  if (!id.success) return fail('Não achamos essa questão.', 404);
  const [q] = await questionsById([id.data]);
  if (!q) return fail('Não achamos essa questão.', 404);
  return json({ questao: { ...q, correct: -1, explanation: null, review: undefined } });
}
