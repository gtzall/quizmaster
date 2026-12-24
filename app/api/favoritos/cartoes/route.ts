import { fichaDe } from '@/lib/acervo/folha';
import { PROVAS } from '@/lib/acervo/provas';
import { chavesSchema, MAX_FAVORITOS, partir, POUCOS, type QuestaoFavorita, type Tipo } from '@/lib/favoritos';
import { AREA_LABEL } from '@/lib/questions/types';
import { currentUser } from '@/lib/server/auth';
import { favoritosDe } from '@/lib/server/favoritos';
import { fail, json, readBody } from '@/lib/server/http';
import { clientIp, overLimit } from '@/lib/server/limits';
import { questionsById } from '@/lib/server/questions';
import { canView, getQuiz, summarise } from '@/lib/server/quizzes';

/** Words only: no pictures, no marks of formatting. */
const limpo = (s: string) => s.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/[*_#>]+/g, '').replace(/\s+/g, ' ').trim();

/** Exams of the same boards, the closest years first, for a list that is still short. With nothing marked, the newest of four boards. */
function perto(ids: string[]) {
  if (!ids.length) return (['enem', 'ita', 'fuvest', 'uerj'] as const).flatMap(b => PROVAS.filter(p => p.banca === b).sort((x, y) => y.ano - x.ano)[0] ?? []);
  const minhas = ids.flatMap(id => PROVAS.find(p => p.id === id) ?? []);
  const longe = (ano: number, banca: string) => Math.min(...minhas.filter(m => m.banca === banca).map(m => Math.abs(m.ano - ano)));
  return PROVAS.filter(p => !ids.includes(p.id) && minhas.some(m => m.banca === p.banca && (m.serie ?? null) === (p.serie ?? null)))
    .sort((a, b) => longe(a.ano, a.banca) - longe(b.ano, b.banca) || b.ano - a.ano)
    .slice(0, 4);
}

/** The cards of what someone marked. A question comes without its answer, which only a round shows. */
export async function POST(req: Request) {
  if (overLimit(`cartoes:${clientIp(req)}`, 300, 3600_000)) return fail('Espere um pouco e tente de novo.', 429);
  const body = await readBody(req, chavesSchema);
  if (!body.ok) return body.res;
  const user = await currentUser();
  // Asked before the page is awake: what is in the account comes in the same answer.
  const favoritos = body.data.conta && user ? await favoritosDe(user.id) : null;
  const chaves = [...new Set([...body.data.chaves, ...(favoritos?.map(f => f.k) ?? [])])].slice(0, MAX_FAVORITOS);
  const de = (t: Tipo) => chaves.map(partir).filter(([x]) => x === t).map(([, id]) => id);
  const [questoes, quizzes] = await Promise.all([questionsById(de('questao')), Promise.all(de('quiz').map(id => getQuiz(id).catch(() => null)))]);
  return json({
    uid: user?.id ?? null,
    favoritos,
    chaves,
    perto: chaves.length <= POUCOS ? perto(de('prova')).map(fichaDe) : [],
    provas: de('prova').flatMap(id => PROVAS.find(p => p.id === id) ?? []).map(fichaDe),
    questoes: questoes.map((q): QuestaoFavorita => {
      const texto = limpo(q.prompt).length > 24 ? limpo(q.prompt) : limpo(`${q.context} ${q.prompt}`);
      return { id: q.id, sobre: q.source === 'enem' ? `${AREA_LABEL[q.area]}, ENEM ${q.year}` : `${AREA_LABEL[q.area]}, questão nossa`, area: q.area, texto: texto.length > 170 ? `${texto.slice(0, 170).replace(/\s\S*$/, '')}…` : texto, letras: q.alternatives.map(a => a.letter) };
    }),
    quizzes: quizzes.filter(q => q && canView(q, { userId: user?.id ?? null, admin: false })).map(q => summarise(q!)),
  });
}
