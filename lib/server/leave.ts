import { eraseUser, type UserRecord } from './auth';
import { TTL_DAYS, type Challenge } from './challenges';
import { getClass, leaveClass } from './classes';
import { erasePlayer, getPlayer, memberPrefix } from './players';
import { eraseHistory, getHistory } from './progress';
import { all, poolOf } from './pool';
import { deleteQuiz, idsByOwner, listByOwner } from './quizzes';
import { chaveDosFavoritos, favoritosDe } from './favoritos';
import { chaveDasFolhas, folhasDe, sairDosDesafios } from './folhas';
import { chaveDoPlano, planoDe } from './plano';
import { chaveDasRedacoes, redacoesDe } from './redacoes';
import { del, list, updateJSON } from './store';

/**
 * Everything one person left here, taken out by that person. At most eight jobs run
 * at a time. The player goes after what is found through it, and the way in goes
 * last, so if a step fails they can still sign in and ask again.
 */
// shortcut: reads every open challenge, eight at a time, to find theirs; keep a list per person if there are ever thousands.
export async function deleteAccount(user: UserRecord): Promise<void> {
  const pool = poolOf(8);
  const { classes } = await getPlayer(user.id);
  const each = async (keys: Promise<string[]>, work: (key: string) => Promise<unknown>) => all((await keys).map(key => pool(() => work(key))));
  const listed = (prefix: string) => pool(() => list(prefix));
  /** Theirs, but not in a class they are leaving: that takes its own mark. */
  const marks = async (prefix: string) => (await listed(prefix)).filter(key => key.endsWith(`/${user.id}.json`) && !classes.some(code => key.startsWith(memberPrefix(code))));

  await all([
    // A class that is gone has only their own mark left to take.
    ...classes.map(async code => leaveClass(user.id, (await pool(() => getClass(code))) ?? { code, ownerId: '' }, pool)),
    // Answers given to challenges, and the marks of classes they were taken out of.
    each(marks('desafio-respostas/'), del),
    each(marks(memberPrefix('').slice(0, -1)), del),
    // A challenge they sent stays open for whoever got the link, without saying who sent it.
    each(listed('desafios/'), key => updateJSON<Challenge>(key, c => (c?.by.userId === user.id ? { ...c, by: { ...c.by, nick: null, userId: null } } : null), { ttlDays: TTL_DAYS })),
    sairDosDesafios(user.id, pool),
    each(pool(() => idsByOwner(user.id)), id => deleteQuiz({ id, ownerId: user.id })),
    ...[chaveDasFolhas, chaveDosFavoritos, chaveDasRedacoes, chaveDoPlano].map(keyOf => pool(() => del(keyOf(user.id)))),
    pool(() => eraseHistory(user.id)),
  ]);
  await erasePlayer(user.id);
  await eraseUser(user);
}

/** A copy of all of it, for the person to keep. */
export async function everythingOf(user: UserRecord) {
  return {
    conta: { nome: user.name, email: user.email, criadaEm: user.createdAt },
    // Ids are of no use outside: undefined leaves them out of the file.
    jogador: { ...(await getPlayer(user.id)), userId: undefined },
    historico: await getHistory(user.id),
    provas: await folhasDe(user.id),
    favoritos: await favoritosDe(user.id),
    plano: (await planoDe(user.id))?.plano ?? null,
    redacoes: (await redacoesDe(user.id)).map(g => g.redacao),
    quizzes: (await listByOwner(user.id)).map(q => ({ ...q, ownerId: undefined })),
  };
}
