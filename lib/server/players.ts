import { revalidateTag, unstable_cache } from 'next/cache';
import { DEFAULT_LOOK, isCast, toCast, type CastId } from '@/components/cast/types';
import { earned, recoveredAreas, weakAreas, type BadgeId } from '../game/badges';
import { nickKey, nickProblem } from '../game/nickname';
import {
  dayOf,
  MAX_HITS_PER_DAY,
  periodPoints,
  periodStart,
  PERIODS,
  place,
  POINTS_PER_HIT,
  robotRunners,
  ROBOTS_UNTIL,
  streak,
  windowed,
  type Board,
  type Days,
  type RoundFacts,
  type Runner,
  shiftDay,
} from '../game/ranking';
import { dueNow, mergeSlips, REASONS, review, SLIP_ID, type Marked, type Slips } from '../game/review';
import { topicById } from '../questions/topics';
import type { UserRecord } from './auth';
import { all } from './pool';
import { del, getJSON, list, putJSON, updateJSON } from './store';

/**
 * One record per person, written only by that person's own requests (or by the
 * owner of a class removing them). Rankings are always derived from these
 * records, so there is no shared list for two requests to overwrite.
 */
export interface Player {
  userId: string;
  nick: string | null;
  look: CastId;
  worn: BadgeId | null;
  /** Shown in the public ranking. Off until the person turns it on. */
  open: boolean;
  days: Days;
  hits: number;
  /** Rounds already counted, newest last. */
  rounds: string[];
  /** What was already seen this week: a question is worth points once a week. */
  week: { start: string; seen: string[]; areas: string[] };
  weak: string[];
  /** Missed questions waiting to come back. Private. */
  slips?: Slips;
  /** Missed questions answered right when they came back, ever. */
  mended?: number;
  badges: Partial<Record<BadgeId, string>>;
  classes: string[];
}

const playerKey = (userId: string) => `jogadores/${userId}.json`;
/** Marks who is in the public ranking, so listing it does not read everyone. */
const openKey = (userId: string) => `ranking/${userId}.json`;
const nameKey = (nick: string) => `apelidos/${nickKey(nick)}.json`;

const MAX_ROUNDS = 400;
const MAX_DAYS = 400;

const blank = (userId: string): Player => ({
  userId,
  nick: null,
  look: DEFAULT_LOOK,
  worn: null,
  open: false,
  days: {},
  hits: 0,
  rounds: [],
  week: { start: '', seen: [], areas: [] },
  weak: [],
  badges: {},
  classes: [],
});

export const reviewView = (slips: Slips | undefined, today: string) => {
  const all = Object.values(slips ?? {});
  return { due: dueNow(slips ?? {}, today).length, total: all.length, next: all.map(s => s.due).sort()[0] ?? null };
};

/** Characters changed once already, so an old record may name one that is gone. */
const read = (p: Player | null, userId: string): Player => (p ? { ...p, look: toCast(p.look) } : blank(userId));

export const getPlayer = async (userId: string): Promise<Player> => read(await getJSON<Player>(playerKey(userId)), userId);

export const changePlayer = async (userId: string, change: (p: Player) => Player | null): Promise<Player | null> => updateJSON<Player>(playerKey(userId), p => change(read(p, userId)));

/** What the person sees about themselves. */
export const ownView = (p: Player, now = Date.now()) => {
  const today = dayOf(now);
  return {
    nick: p.nick,
    look: p.look,
    worn: p.worn,
    open: p.open,
    badges: p.badges,
    hits: p.hits,
    streak: streak(p.days, today),
    points: { semana: periodPoints(p.days, 'semana', today), mes: periodPoints(p.days, 'mes', today), ano: periodPoints(p.days, 'ano', today) },
    inClass: p.classes.length,
    review: reviewView(p.slips, today),
  };
};
export type OwnView = ReturnType<typeof ownView>;

export interface ProfileInput {
  nick?: string;
  look?: string;
  worn?: string | null;
  open?: boolean;
}

/** Returns the new record or a message for the form. */
export async function saveProfile(user: UserRecord, input: ProfileInput): Promise<Player | string> {
  const before = await getPlayer(user.id);
  if (input.look !== undefined && !isCast(input.look)) return 'Esse personagem não existe.';
  // hasOwn, because "constructor" is "in" every object.
  if (input.worn && !Object.hasOwn(before.badges, input.worn)) return 'Você ainda não ganhou essa conquista.';
  const nick = input.nick?.trim();
  if ((input.open ?? before.open) && !(nick ?? before.nick)) return 'Escolha um apelido antes de entrar no ranking.';

  let claimed = false;
  if (nick !== undefined && nick !== before.nick) {
    const problem = nickProblem(nick, user);
    if (problem) return problem;
    if (!before.nick || nickKey(nick) !== nickKey(before.nick)) {
      // createOnly makes this index the lock for unique nicknames.
      claimed = await putJSON(nameKey(nick), { userId: user.id }, { createOnly: true });
      if (!claimed && (await getJSON<{ userId: string }>(nameKey(nick)))?.userId !== user.id) return 'Esse apelido já é de alguém. Tente outro.';
    }
  }
  let replaced: string | null = null;
  const next = await changePlayer(user.id, p => {
    replaced = p.nick;
    return {
      ...p,
      nick: nick ?? p.nick,
      look: (input.look as CastId | undefined) ?? p.look,
      worn: input.worn === undefined ? p.worn : (input.worn as BadgeId | null),
      open: input.open ?? p.open,
    };
  });
  if (!next) throw new Error('player not saved');
  if (replaced && next.nick && nickKey(replaced) !== nickKey(next.nick)) await del(nameKey(replaced));
  if (input.open !== undefined) await (next.open ? putJSON(openKey(user.id), {}) : del(openKey(user.id)));
  // Leaving the ranking, or a new name, shows at once and not after the cache time.
  revalidateTag('ranking', { expire: 0 });
  for (const code of next.classes) revalidateTag(`turma-${code}`, { expire: 0 });
  return next;
}

/** Adds one checked round. Safe to call twice: the round id counts once. */
export async function countRound(userId: string, roundId: string, facts: RoundFacts, hits: Marked[], maxHits: number, now = Date.now()) {
  const today = dayOf(now);
  const start = periodStart('semana', today);
  let gained = 0;
  let repeated = 0;
  let fresh: BadgeId[] = [];
  let before = 0;
  /** The first round of the day, and whether there was one yesterday too. */
  let day: 'first' | 'back' | null = null;
  const next = await changePlayer(userId, p => {
    // Runs again if another request wrote first, so nothing is carried over.
    gained = 0;
    repeated = 0;
    fresh = [];
    day = null;
    before = periodPoints(p.days, 'semana', today);
    if (p.rounds.includes(roundId)) return null;
    const week = p.week.start === start ? p.week : { start, seen: [], areas: [] };
    const seen = new Set(week.seen);
    const areas = new Set(week.areas);
    const already = (p.days[today] ?? 0) / POINTS_PER_HIT;
    let room = Math.max(0, Math.min(maxHits, MAX_HITS_PER_DAY - already));
    let counted = 0;
    for (const h of hits) {
      if (h.right && (h.known || seen.has(h.id))) repeated++;
      else if (h.right && room > 0) {
        counted++;
        room--;
        if (h.area !== 'geral') areas.add(h.area);
      }
      seen.add(h.id);
    }
    gained = counted * POINTS_PER_HIT;
    if (facts.answered && !(today in p.days)) day = shiftDay(today, -1) in p.days ? 'back' : 'first';
    const days = facts.answered ? { ...p.days, [today]: (p.days[today] ?? 0) + gained } : p.days;
    const kept = Object.fromEntries(Object.entries(days).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, MAX_DAYS));
    const total = p.hits + counted;
    const seenAgain = review(p.slips ?? {}, hits, today);
    const mended = (p.mended ?? 0) + seenAgain.mended;
    const got = earned({ days: kept, today, mended, weak: p.weak, areasThisWeek: [...areas], round: facts });
    fresh = got.filter(b => !(b in p.badges));
    const back = recoveredAreas(facts, p.weak);
    return {
      ...p,
      days: kept,
      hits: total,
      rounds: [...p.rounds, roundId].slice(-MAX_ROUNDS),
      week: { start, seen: [...seen], areas: [...areas] },
      slips: seenAgain.slips,
      mended,
      weak: [...new Set([...p.weak.filter(a => !back.includes(a)), ...weakAreas(facts)])],
      badges: { ...p.badges, ...Object.fromEntries(fresh.map(b => [b, new Date(now).toISOString()])) },
    };
  });
  return { counted: next !== null, gained, repeated, badges: fresh, before, day: day as 'first' | 'back' | null, player: next ?? (await getPlayer(userId)) };
}

/** Takes the person out of the ranking, frees the nickname and drops the record. */
export async function erasePlayer(userId: string): Promise<void> {
  const { nick } = await getPlayer(userId);
  await all([openKey(userId), ...(nick ? [nameKey(nick)] : [])].map(del));
  await del(playerKey(userId));
  revalidateTag('ranking', { expire: 0 });
}

export async function giveBadge(userId: string, badge: BadgeId): Promise<void> {
  await changePlayer(userId, p => (badge in p.badges ? null : { ...p, badges: { ...p.badges, [badge]: new Date().toISOString() } }));
}

/** Why a question went wrong, in the person's own notebook. */
export const noteReason = (userId: string, id: string, why: number) =>
  changePlayer(userId, p => (p.slips && Object.hasOwn(p.slips, id) && why < REASONS.length ? { ...p, slips: { ...p.slips, [id]: { ...p.slips[id], why } } } : null));

/** Brings the notebook a visitor filled before signing in. Only known shapes get through. */
export async function bringSlips(userId: string, incoming: Slips): Promise<void> {
  const clean: Slips = {};
  for (const [id, s] of Object.entries(incoming)) if (SLIP_ID.test(id)) clean[id] = { ...s, topic: topicById(s.topic)?.id };
  await changePlayer(userId, p => ({ ...p, slips: mergeSlips(p.slips ?? {}, clean) }));
}

type Row = Runner & { id: string };

const toRow = (p: Player, today: string): Row => ({
  id: p.userId,
  nick: p.nick!,
  look: p.look,
  worn: p.worn,
  points: { semana: periodPoints(p.days, 'semana', today), mes: periodPoints(p.days, 'mes', today), ano: periodPoints(p.days, 'ano', today) },
});

const idFromKey = (key: string) => key.split('/').pop()!.replace(/\.json$/, '');

// shortcut: reads one record per person in the ranking; fine for a few hundred,
// keep a daily summary per week beyond that.
const openRows = (today: string) =>
  unstable_cache(
    async () => {
      const players = await Promise.all((await list('ranking/')).map(k => getPlayer(idFromKey(k))));
      return players.filter(p => p.open && p.nick).map(p => toRow(p, today));
    },
    ['ranking', today],
    { revalidate: 300, tags: ['ranking'] }
  )();

export const memberPrefix = (code: string) => `turma-membros/${code}/`;

const classRows = (code: string, today: string) =>
  unstable_cache(
    async () => {
      const players = await Promise.all((await list(memberPrefix(code))).map(k => getPlayer(idFromKey(k))));
      // The person's own record has the last word on where they are.
      return players.filter(p => p.nick && p.classes.includes(code)).map(p => toRow(p, today));
    },
    ['turma', code, today],
    { revalidate: 120, tags: [`turma-${code}`] }
  )();

export interface RankingView {
  board: Board;
  /** Real people in it, robots left out. */
  people: number;
  /** Everyone in a class, with or without points. */
  members?: { nick: string; look: CastId; you: boolean }[];
  robots: boolean;
}

/** The public ranking, or a class. `me` is read fresh, so your own column is never late. */
export async function ranking(me: Player | null, code?: string, now = Date.now()): Promise<RankingView> {
  const today = dayOf(now);
  let rows = await (code ? classRows(code, today) : openRows(today));
  const inside = !!me?.nick && (code ? me.classes.includes(code) : me.open);
  if (me) {
    rows = rows.filter(r => r.id !== me.userId);
    if (inside) rows.push(toRow(me, today));
  }
  const robots = rows.length < ROBOTS_UNTIL;
  const runners: Runner[] = rows.map(({ id, ...r }) => (id === me?.userId ? { ...r, you: true } : r));
  if (robots) runners.push(...robotRunners(today));
  return { board: Object.fromEntries(PERIODS.map(p => [p, windowed(place(runners, p))])) as unknown as Board, people: rows.length, robots, ...(code ? { members: rows.map(r => ({ nick: r.nick, look: toCast(r.look), you: r.id === me?.userId })) } : {}) };
}
