import { BOT_PROFILES } from '@/lib/game/bot';
import { currentUser } from '@/lib/server/auth';
import { getChallenge } from '@/lib/server/challenges';
import { fail, json } from '@/lib/server/http';
import { loadQuestions, type SourceRequest } from '@/lib/server/questions';
import { isDifficulty, isRoundMode, openRound } from '@/lib/server/rounds';
import { AREA_LABEL, isEnemArea } from '@/lib/questions/types';

/** Hands out a round: the questions without their answers, and the sealed ticket that knows them. */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const uid = (await currentUser())?.id ?? null;

  if (p.get('source') === 'desafio') {
    const c = await getChallenge(p.get('code') ?? '');
    if (!c) return fail('Esse desafio não existe mais.', 404);
    const round = openRound({ uid, mode: 'desafio', label: c.label, questions: c.questions, desafio: c.code });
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
    : `${mode === 'prova' ? 'Prova' : mode === 'estudo' ? 'Estudo' : 'Treino'}${request.source === 'enem' ? ' do ENEM' : ''}${request.source === 'enem' && request.year !== 'any' ? ` ${request.year}` : ''}, ${area}`;
  const set = await loadQuestions(request);
  return json({ ...openRound({ uid, mode, label, questions: set.questions, robot }), notice: set.notice });
}
