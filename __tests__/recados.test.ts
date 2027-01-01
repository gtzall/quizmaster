jest.mock('next/cache', () => ({ unstable_cache: (f: () => unknown) => f, revalidateTag: () => undefined }));
jest.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined, set: () => undefined, delete: () => undefined }) }));

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { POST } from '@/app/api/contato/route';
import { DIAS_CONTATO, DIAS_RECADO, parteDoSite } from '@/lib/contato';
import { guardarRecado, lerRecados, mudarRecado, MAX_RECADOS, MAX_RECADOS_POR_DIA, recadoSchema, varrerRecados } from '@/lib/server/recados';
import { getJSON, list, putJSON } from '@/lib/server/store';

const root = mkdtempSync(path.join(tmpdir(), 'qm-r-'));
beforeEach(() => {
  delete process.env.BLOB_READ_WRITE_TOKEN;
  process.env.QM_DATA_DIR = mkdtempSync(path.join(root, 'd-'));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

const DIA = 86_400_000;
const AGORA = Date.parse('2027-01-10T15:00:00Z');
const base = { assunto: 'sugestao', texto: 'Queria um modo escuro.', versao: '2.0.0' };
const um = (mais: object = {}) => recadoSchema.parse({ ...base, ...mais });
const post = (corpo: unknown) => POST(new Request('http://localhost/api/contato', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }));

it('takes the three subjects, a text with some size and an optional e-mail', () => {
  const ok = (x: object) => recadoSchema.safeParse({ ...base, ...x }).success;
  for (const x of [{}, { assunto: 'privacidade' }, { email: '' }, { email: 'ana@example.com' }, { pagina: '/provas' }]) expect([x, ok(x)]).toEqual([x, true]);
  for (const x of [{ assunto: 'outro' }, { texto: 'oi' }, { texto: 'a'.repeat(1001) }, { email: 'ana' }, { pagina: '/turmas/abcdefghjk' }, { nome: 'Ana' }]) expect([x, ok(x)]).toEqual([x, false]);
  expect(um({ texto: 'escreve para ana@example.com' }).texto).toBe('escreve para [e-mail apagado]');
  expect(['/turmas/abc234defg', '/desafio/x?y', '/', 'https://x'].map(parteDoSite)).toEqual(['/turmas', '/desafio', '/', '/']);
});

it('keeps the e-mail apart from the message, and only when it was given', async () => {
  await guardarRecado(um(), AGORA);
  expect(await list('recados-contato/')).toEqual([]);
  await guardarRecado(um({ email: 'ana@example.com' }), AGORA);
  expect(JSON.stringify(await getJSON('recados.json'))).not.toContain('ana@');
  const [a, b] = await lerRecados(AGORA);
  expect([a.email, b.email]).toEqual(['ana@example.com', undefined]);
});

it('forgets the e-mail after its days, and the message after its own', async () => {
  await guardarRecado(um({ email: 'ana@example.com' }), AGORA);
  await varrerRecados(AGORA + DIAS_CONTATO * DIA);
  expect(await list('recados-contato/')).toHaveLength(1);
  // Not shown past the day, even before it is swept.
  expect((await lerRecados(AGORA + (DIAS_CONTATO + 1) * DIA))[0]).not.toHaveProperty('email');
  await varrerRecados(AGORA + (DIAS_CONTATO + 1) * DIA);
  expect(await list('recados-contato/')).toEqual([]);
  expect(await lerRecados(AGORA + DIAS_CONTATO * DIA)).toHaveLength(1);
  await varrerRecados(AGORA + (DIAS_RECADO + 1) * DIA);
  expect(await getJSON('recados.json')).toMatchObject({ lista: [] });
});

it('has a limit a day and in all, gives up solved ones first, and leaves no e-mail of a refused one', async () => {
  await putJSON('recados.json', { lista: [], hoje: { dia: '2027-01-10', n: MAX_RECADOS_POR_DIA } });
  expect(await guardarRecado(um({ email: 'ana@example.com' }), AGORA)).toBe(false);
  expect(await list('recados-contato/')).toEqual([]);
  const cheia = Array.from({ length: MAX_RECADOS }, (_, i) => ({ id: `r${i}`, assunto: 'problema', texto: 'x', em: '2027-01-09', versao: '1' }));
  await putJSON('recados.json', { lista: cheia, hoje: { dia: '2027-01-09', n: 9 } });
  expect(await guardarRecado(um(), AGORA)).toBe(false);
  await putJSON('recados.json', { lista: cheia.map((r, i) => (i === 5 ? { ...r, resolvido: '2027-01-09' } : r)), hoje: { dia: '2027-01-09', n: 9 } });
  expect(await guardarRecado(um(), AGORA)).toBe(true);
  const ids = (await lerRecados(AGORA)).map(r => r.id);
  expect(ids).toHaveLength(MAX_RECADOS);
  expect(ids).not.toContain('r5');
});

it('answers anyone, refuses what it does not know and stops a flood', async () => {
  expect((await post(base)).status).toBe(201);
  expect(Object.keys((await lerRecados())[0]).sort()).toEqual(['assunto', 'em', 'id', 'texto', 'versao']);
  expect((await post({ ...base, email: 'x' })).status).toBe(422);
  let ultimo = 0;
  for (let i = 0; i < 15; i++) ultimo = (await post(base)).status;
  expect(ultimo).toBe(429);
});

it('the owner can solve, open again and delete, and solving takes the e-mail for good', async () => {
  await guardarRecado(um({ email: 'ana@example.com' }), AGORA);
  await guardarRecado(um({ email: 'bia@example.com', texto: 'Outro recado.' }), AGORA);
  const [b, a] = await lerRecados(AGORA);
  expect(await mudarRecado(a.id, 'resolver', AGORA)).toBe(true);
  expect(await list('recados-contato/')).toEqual([`recados-contato/${b.id}.json`]);
  expect((await lerRecados(AGORA)).map(r => [r.id, r.resolvido])).toEqual([[b.id, undefined], [a.id, '2027-01-10']]);
  await mudarRecado(a.id, 'reabrir', AGORA);
  const volta = (await lerRecados(AGORA)).find(r => r.id === a.id)!;
  expect([volta.resolvido, volta.email]).toEqual([undefined, undefined]);
  await mudarRecado(b.id, 'apagar', AGORA);
  expect(await list('recados-contato/')).toEqual([]);
  expect(await lerRecados(AGORA)).toHaveLength(1);
  expect(await mudarRecado('nao-existe-aqui-', 'resolver', AGORA)).toBe(false);
});
