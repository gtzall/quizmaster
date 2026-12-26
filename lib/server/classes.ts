import { revalidateTag } from 'next/cache';
import { nickKey } from '../game/nickname';
import { CLASS_NAMES, MAX_CLASSES, MAX_MEMBERS } from '../game/classes';
import { newCode } from './crypto';
import { changePlayer, getPlayer, memberPrefix, type Player } from './players';
import { all, poolOf } from './pool';
import { del, getJSON, list, putJSON } from './store';

export interface ClassRecord {
  code: string;
  /** Index in CLASS_NAMES. */
  name: number;
  ownerId: string;
  createdAt: string;
}

/** Accepts what people paste: spaces, a dash, capitals. */
export function readCode(raw: string): string | null {
  const code = raw.toLowerCase().replace(/[\s-]/g, '');
  return /^[2-9a-hjkmnp-z]{10}$/.test(code) ? code : null;
}

const classKey = (code: string) => `turmas/${code}.json`;
const memberKey = (code: string, userId: string) => `${memberPrefix(code)}${userId}.json`;
interface Member {
  removed?: true;
}

export async function getClass(code: string): Promise<ClassRecord | null> {
  const clean = readCode(code);
  return clean ? getJSON<ClassRecord>(classKey(clean)) : null;
}

export async function createClass(userId: string, name: number): Promise<ClassRecord | string> {
  const player = await getPlayer(userId);
  if (!player.nick) return 'Escolha um apelido antes de criar a turma.';
  if (player.classes.length >= MAX_CLASSES) return `Dá para estar em até ${MAX_CLASSES} turmas. Saia de uma antes.`;
  const record: ClassRecord = { code: newCode(), name: name % CLASS_NAMES.length, ownerId: userId, createdAt: new Date().toISOString() };
  if (!(await putJSON(classKey(record.code), record, { createOnly: true }))) return 'Não deu para criar agora. Tente de novo.';
  const joined = await joinClass(userId, record);
  return typeof joined === 'string' ? joined : record;
}

/** The limit is checked inside the update, so parallel joins cannot pass it. */
export async function joinClass(userId: string, c: ClassRecord): Promise<Player | string> {
  const key = memberKey(c.code, userId);
  if ((await getJSON<Member>(key))?.removed) return 'Quem criou a turma tirou você dela.';
  const members = await list(memberPrefix(c.code));
  if (!members.includes(key) && members.length >= MAX_MEMBERS) return `Essa turma já tem ${MAX_MEMBERS} pessoas.`;
  let problem: string | null = null;
  const next = await changePlayer(userId, p => {
    problem = null;
    if (!p.nick) problem = 'Escolha um apelido antes de entrar.';
    else if (!p.classes.includes(c.code) && p.classes.length >= MAX_CLASSES) problem = `Dá para estar em até ${MAX_CLASSES} turmas. Saia de uma antes.`;
    return problem ? null : { ...p, classes: [...new Set([...p.classes, c.code])] };
  });
  if (!next) return problem ?? 'Não deu para entrar agora.';
  await putJSON(key, {});
  // Parallel joins can pass the first count, so it is checked again with this one in.
  if (c.ownerId !== userId && (await list(memberPrefix(c.code))).length > MAX_MEMBERS) {
    await leaveClass(userId, c);
    return `Essa turma já tem ${MAX_MEMBERS} pessoas.`;
  }
  revalidateTag(`turma-${c.code}`, { expire: 0 });
  return next;
}

const dropFrom = (userId: string, code: string) => changePlayer(userId, p => (p.classes.includes(code) ? { ...p, classes: p.classes.filter(x => x !== code) } : null));

/**
 * When the owner leaves, the class closes for everyone: the others first, then the
 * class, then the owner. If it stops half way, the owner can ask again and it goes on.
 */
export async function leaveClass(userId: string, c: Pick<ClassRecord, 'code' | 'ownerId'>, pool = poolOf(8)): Promise<void> {
  const own = memberKey(c.code, userId);
  const leave = (key: string) =>
    pool(async () => {
      await dropFrom(key.split('/').pop()!.replace(/\.json$/, ''), c.code);
      await del(key);
    });
  if (c.ownerId === userId) {
    const others = async () => all((await pool(() => list(memberPrefix(c.code)))).filter(key => key !== own).map(leave));
    await others();
    await pool(() => del(classKey(c.code)));
    // Whoever came in while it was closing.
    await others();
  }
  await leave(own);
  revalidateTag(`turma-${c.code}`, { expire: 0 });
}

/** Owner only. The mark stays, so the same link does not bring the person back. */
export async function removeMember(ownerId: string, c: ClassRecord, nick: string): Promise<boolean> {
  if (c.ownerId !== ownerId) return false;
  if (!nickKey(nick)) return false;
  const target = (await getJSON<{ userId: string }>(`apelidos/${nickKey(nick)}.json`))?.userId;
  if (!target || target === ownerId || !(await getPlayer(target)).classes.includes(c.code)) return false;
  await putJSON(memberKey(c.code, target), { removed: true } satisfies Member);
  await dropFrom(target, c.code);
  revalidateTag(`turma-${c.code}`, { expire: 0 });
  return true;
}

export async function classesOf(player: Player) {
  const found = await Promise.all(player.classes.map(getClass));
  return found.filter((c): c is ClassRecord => !!c).map(c => ({ code: c.code, name: CLASS_NAMES[c.name], owner: c.ownerId === player.userId }));
}
