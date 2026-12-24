import { toCast } from '@/components/cast/types';
import { entregaSchema } from '@/lib/acervo/entrada';
import { provaDe } from '@/lib/acervo/provas';
import { currentUser } from '@/lib/server/auth';
import { criarDesafio, participante, passe } from '@/lib/server/folhas';
import { fail, json, readBody } from '@/lib/server/http';
import { clientIp, overLimit } from '@/lib/server/limits';

/** Turns a finished sheet into a link for a friend to do the same exam. */
export async function POST(req: Request) {
  if (overLimit(`desafio-prova:${clientIp(req)}`, 40, 3600_000)) return fail('Muitos desafios seguidos. Espere um pouco.', 429);
  const body = await readBody(req, entregaSchema);
  if (!body.ok) return body.res;
  const e = body.data;
  const prova = provaDe(e.prova);
  const eu = prova && (await participante(prova, e, { id: e.id, uid: (await currentUser())?.id ?? null, look: toCast(e.look), ms: e.ms }));
  if (!eu) return fail('Esse cartão não combina com a prova.', 422);
  const d = await criarDesafio(e.prova, eu);
  return d ? json({ code: d.code, passe: passe(d.code) }, 201) : fail('Não deu para criar agora. Tente de novo.', 503);
}
