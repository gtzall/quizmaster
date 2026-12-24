import { currentUser } from '@/lib/server/auth';
import { lerDesafio, passeOk, placarDe } from '@/lib/server/folhas';
import { fail, json } from '@/lib/server/http';

/** Who invited and to which exam. The scores come only for those who already handed theirs in. */
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const d = await lerDesafio((await params).code);
  if (!d) return fail('Esse desafio não existe mais.', 404);
  const uid = (await currentUser())?.id ?? null;
  const dentro = passeOk(d.code, req.headers.get('x-passe')) || (!!uid && d.gente.some(g => g.uid === uid));
  const de = d.gente[0];
  return json({ prova: d.prova, de: de ? { nick: de.nick, look: de.look } : null, quantos: d.gente.length, placar: dentro ? placarDe(d, uid, req.headers.get('x-folha')) : null });
}
