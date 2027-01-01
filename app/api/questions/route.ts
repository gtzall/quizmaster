import { BOT_PROFILES } from '@/lib/game/bot';
import { dueNow, SLIP_ID } from '@/lib/game/review';
import { dayOf } from '@/lib/game/ranking';
import { KNOWN_YEARS } from '@/lib/questions/enem';
import { isNivel, NOME_NIVEL } from '@/lib/questions/nivel';
import { topicById } from '@/lib/questions/topics';
import { currentUser } from '@/lib/server/auth';
import { getChallenge } from '@/lib/server/challenges';
import { markDevice } from '@/lib/server/device';
import { fail, json } from '@/lib/server/http';
import { getPlayer } from '@/lib/server/players';
import { loadQuestions, type SourceRequest } from '@/lib/server/questions';
import { isDifficulty, isRoundMode, openRound } from '@/lib/server/rounds';
import { contar } from '@/lib/server/uso';
import { AREA_LABEL, isEnemArea } from '@/lib/questions/types';

/** Hands out a round: the questions without their answers, and the sealed ticket that knows them. */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const uid = (await currentUser())?.id ?? null;

  if (p.get('source') === 'desafio') {
    const c = await getChallenge(p.get('code') ?? '');
    if (!c) return fail('Esse desafio não existe mais.', 404);
    const round = openRound({ uid, mode: 'desafio', label: c.label, questions: c.questions, desafio: c.code, dev: await markDevice() });
    contar(['rodadas']);
    return json({ ...round, notice: null });
  }

  const mode = p.get('mode') ?? 'treino';
  if (!isRoundMode(mode) || mode === 'desafio') return fail('Modo inválido.', 400);
  const count = Number(p.get('count') ?? 10);
  if (!Number.isInteger(count) || count < 1 || count > 90) return fail('Quantidade inválida.', 400);
  const source = p.get('source') ?? 'enem';

  let request: SourceRequest;
  if (source === 'opentdb' || source === 'local') {
    request = { source, count };
  } else if (source === 'primeiras') {
    const part = Number(p.get('parte'));
    if (![0, 1, 2, 3].includes(part)) return fail('Rodada inválida.', 400);
    request = { source, part, count };
  } else if (source === 'assunto') {
    const topic = topicById(p.get('topic') ?? undefined);
    if (!topic) return fail('Assunto inválido.', 400);
    request = { source, topic, count };
  } else if (source === 'nivel') {
    const level = p.get('nivel');
    const area = p.get('area') ?? 'todas';
    const year = p.get('year') ?? 'any';
    if (!isNivel(level) || (area !== 'todas' && !isEnemArea(area)) || (year !== 'any' && !KNOWN_YEARS.includes(Number(year)))) return fail('Filtro inválido.', 400);
    request = { source, level, area, topic: topicById(p.get('topic') ?? undefined), year: year === 'any' ? year : Number(year), count };
  } else if (source === 'revisao') {
    // Without a list, the account's own notebook says what is due today.
    const asked = p.get('ids')?.split(',').filter(id => SLIP_ID.test(id)).slice(0, 20);
    const ids = asked ?? (uid ? dueNow((await getPlayer(uid)).slips ?? {}, dayOf(Date.now())) : []);
    if (!ids.length) return fail('Nada para revisar agora.', 404);
    request = { source, ids, count };
  } else if (source === 'favoritas') {
    const ids = (p.get('ids') ?? '').split(',').filter(id => SLIP_ID.test(id)).slice(0, 45);
    if (!ids.length) return fail('Nenhuma questão favorita para responder.', 404);
    request = { source, ids, count };
  } else if (source === 'duelo') {
    const area = p.get('area') ?? 'todas';
    if (area !== 'todas' && !isEnemArea(area)) return fail('Área inválida.', 400);
    request = { source, area, count };
  } else if (source === 'enem') {
    const yearParam = p.get('year') ?? 'any';
    const year = yearParam === 'any' ? 'any' : Number(yearParam);
    if (year !== 'any' && (!Number.isInteger(year) || year < 1998 || year > 2100)) return fail('Ano inválido.', 400);
    const area = p.get('area') ?? 'todas';
    if (area !== 'todas' && !isEnemArea(area)) return fail('Área inválida.', 400);
    request = { source, year, area, count };
  } else {
    return fail('Fonte desconhecida.', 400);
  }
  const who = p.get('robo');
  const robot = mode === 'duelo' && isDifficulty(who) ? who : undefined;
  const area = request.source === 'enem' || request.source === 'duelo' ? (request.area === 'todas' ? 'todas as áreas' : AREA_LABEL[request.area]) : 'conhecimentos gerais';
  // Written here because a challenge shows it to another person.
  const label = robot
    ? `Duelo contra ${BOT_PROFILES[robot].name}, ${area}`
    : request.source === 'primeiras'
    ? 'Treino do ENEM, todas as áreas'
    : `${mode === 'prova' ? 'Prova' : mode === 'estudo' ? 'Estudo' : 'Treino'}${request.source === 'enem' ? ' do ENEM' : ''}${request.source === 'enem' && request.year !== 'any' ? ` ${request.year}` : ''}, ${area}`;
  const named = request.source === 'revisao' ? 'Revisão das erradas' : request.source === 'favoritas' ? 'Suas favoritas' : request.source === 'assunto' ? `Treino, ${request.topic.label}` : request.source === 'nivel' ? `Treino ${NOME_NIVEL[request.level].toLowerCase()}, ${request.topic?.label ?? (request.area === 'todas' ? 'todas as áreas' : AREA_LABEL[request.area])}` : label;
  const set = await loadQuestions(request);
  // Nothing to play: the notice says why, and a round without questions is never opened.
  if (!set.questions.length) return set.notice ? fail(set.notice, 503) : fail('Nenhuma questão encontrada para essa escolha.', 404);
  contar(['rodadas']);
  return json({ ...openRound({ uid, mode, label: named, questions: set.questions, robot, dev: await markDevice(), free: request.source === 'revisao' || request.source === 'favoritas' }), notice: set.notice });
}
