import { isAdmin } from '@/lib/server/auth';
import { changeExplanation } from '@/lib/server/explanations';
import { fail, json, readBody } from '@/lib/server/http';
import { explanationSchema } from '@/lib/validation';

export async function POST(req: Request) {
  if (!(await isAdmin())) return fail('Sua entrada venceu. Entre de novo em /admin.', 401);
  const body = await readBody(req, explanationSchema);
  if (!body.ok) return body.res;
  const next = await changeExplanation(body.data.id, body.data.change);
  return typeof next === 'string' ? fail(next, 422) : json({ reading: next });
}
