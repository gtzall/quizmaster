import { fail, json } from '@/lib/server/http';
import { loadQuestions, type SourceRequest } from '@/lib/server/questions';
import { isEnemArea } from '@/lib/questions/types';

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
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
  return json(await loadQuestions(request));
}
