import { CLASS_NAMES } from '@/lib/game/classes';
import { currentUser } from '@/lib/server/auth';
import { getClass } from '@/lib/server/classes';
import { fail, json } from '@/lib/server/http';
import { getPlayer, ranking } from '@/lib/server/players';

export async function GET(req: Request) {
  const user = await currentUser();
  const me = user ? await getPlayer(user.id) : null;
  const code = new URL(req.url).searchParams.get('turma');
  if (!code) return json({ ...(await ranking(me)), group: null });
  const c = await getClass(code);
  // Same answer for "no such class" and "not yours", so codes cannot be probed here.
  if (!c || !me?.classes.includes(c.code)) return fail('Você não está nessa turma.', 404);
  return json({ ...(await ranking(me, c.code)), group: { code: c.code, name: CLASS_NAMES[c.name], owner: c.ownerId === me.userId } });
}
