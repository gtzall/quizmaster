import { toCast } from '@/components/cast/types';
import { entregaSchema } from '@/lib/acervo/entrada';
import { corrigir, faltaram } from '@/lib/acervo/folha';
import { provaDe } from '@/lib/acervo/provas';
import { currentUser } from '@/lib/server/auth';
import { entrarNoDesafio, guardar, lerDesafio, participante, passe, placarDe } from '@/lib/server/folhas';
import { fail, json, readBody } from '@/lib/server/http';
import { clientIp, overLimit } from '@/lib/server/limits';
import { primeiraEntrega } from '@/lib/server/rounds';
import { contar } from '@/lib/server/uso';

/**
 * Corrects an answer sheet with the official key. The key is public, so nothing here gives points: anyone could copy it.
 */
export async function POST(req: Request) {
  if (overLimit(`folha:${clientIp(req)}`, 120, 3600_000)) return fail('Muitas entregas seguidas. Espere um pouco.', 429);
  const body = await readBody(req, entregaSchema);
  if (!body.ok) return body.res;
  const e = body.data;
  const prova = provaDe(e.prova);
  if (!prova) return fail('Não achamos essa prova.', 404);
  const correcao = corrigir(prova, e);
  if (!correcao) return fail('Esse cartão não combina com a prova. Confira a versão e a língua.', 422);

  const uid = (await currentUser())?.id ?? null;
  const versao = prova.versoes.find(v => v.nome === e.versao)!;
  const base = { ...correcao, gabarito: versao.gabarito, conferidoEm: prova.conferidoEm };
  if (e.so) return json(base);
  if (await primeiraEntrega(e.id)) contar(['entregues']);

  if (uid) await guardar(uid, [{ id: e.id, prova: prova.id, versao: e.versao, certas: correcao.certas, total: correcao.total, ms: e.ms, em: new Date().toISOString(), ...faltaram(correcao.itens) }]);

  const d = e.desafio ? await lerDesafio(e.desafio) : null;
  if (!d || d.prova !== prova.id) return json(base);
  const eu = await participante(prova, e, { id: e.id, uid, look: toCast(e.look), ms: e.ms });
  const depois = (eu && (await entrarNoDesafio(d.code, eu))) ?? d;
  return json({ ...base, desafio: { code: d.code, passe: passe(d.code), placar: placarDe(depois, uid, e.id) } });
}
