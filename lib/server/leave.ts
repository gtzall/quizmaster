import { eraseUser, type UserRecord } from './auth';
import { TTL_DAYS, type Challenge } from './challenges';
import { getClass, leaveClass } from './classes';
import { erasePlayer, getPlayer, memberPrefix } from './players';
import { eraseHistory, getHistory } from './progress';
import { deleteQuiz, listByOwner } from './quizzes';
import { chaveDosFavoritos, favoritosDe } from './favoritos';
import { chaveDasFolhas, folhasDe, sairDosDesafios } from './folhas';
import { chaveDasRedacoes, redacoesDe } from './redacoes';
import { del, list, updateJSON } from './store';

/**
 * Everything one person left here, taken out by that person. The way in goes
 * last, so if a step fails they can still sign in and ask again.
 */
// shortcut: reads every open challenge to find theirs; keep a list per person if there are ever thousands.
export async function deleteAccount(user: UserRecord): Promise<void> {
  const { classes } = await getPlayer(user.id);
  for (const code of classes) {
    const c = await getClass(code);
    if (c) await leaveClass(user.id, c);
  }
  const theirs = (key: string) => key.endsWith(`/${user.id}.json`);
  // Answers given to challenges, and the marks of classes they were taken out of.
  for (const key of [...(await list('desafio-respostas/')), ...(await list(memberPrefix('').slice(0, -1)))]) if (theirs(key)) await del(key);
  // A challenge they sent stays open for whoever got the link, without saying who sent it.
  for (const key of await list('desafios/')) await updateJSON<Challenge>(key, c => (c?.by.userId === user.id ? { ...c, by: { ...c.by, nick: null, userId: null } } : null), { ttlDays: TTL_DAYS });
  for (const q of await listByOwner(user.id)) await deleteQuiz(q);
  await sairDosDesafios(user.id);
  await del(chaveDasFolhas(user.id));
  await del(chaveDosFavoritos(user.id));
  await del(chaveDasRedacoes(user.id));
  await eraseHistory(user.id);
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
    redacoes: (await redacoesDe(user.id)).map(g => g.redacao),
    quizzes: (await listByOwner(user.id)).map(q => ({ ...q, ownerId: undefined })),
  };
}
