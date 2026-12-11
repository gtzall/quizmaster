import { currentUser, toPublic } from '@/lib/server/auth';
import { json } from '@/lib/server/http';

export async function GET() {
  const user = await currentUser();
  return json({ user: user ? toPublic(user) : null });
}
