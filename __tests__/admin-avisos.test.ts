jest.mock('next/cache', () => ({ unstable_cache: (f: () => unknown) => f, revalidateTag: () => undefined }));
const jar = new Map<string, string>();
jest.mock('next/headers', () => ({ cookies: async () => ({ get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined), set: (k: string, v: string) => void jar.set(k, v), delete: (k: string) => void jar.delete(k) }) }));

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { GET, POST } from '@/app/api/admin/avisos/route';
import { comNome } from '@/lib/server/alvos';
import { createAdmin, createUser, startSession } from '@/lib/server/auth';
import { avisar, avisoSchema, lerAvisos, mudarAviso, varrerAvisos } from '@/lib/server/avisos';
import { getJSON } from '@/lib/server/store';

const root = mkdtempSync(path.join(tmpdir(), 'qm-aa-'));
beforeEach(() => {
  delete process.env.BLOB_READ_WRITE_TOKEN;
  process.env.QM_DATA_DIR = mkdtempSync(path.join(root, 'd-'));
  jar.clear();
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

const mandar = (x: object = {}, agora?: number) => avisar(avisoSchema.parse({ sobre: 'questao', id: 'local-1', motivo: 'texto', onde: 'treino', versao: '1', ...x }), agora);
const post = (corpo: unknown) => POST(new Request('http://localhost/api/admin/avisos', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }));
const get = (q: string) => GET(new Request(`http://localhost/api/admin/avisos?questao=${q}`));
const ACAO = { tipo: 'aviso', id: 'questao:local-1', acao: 'resolver' };

it('answers only the administrator: not a visitor, not a student', async () => {
  await mandar();
  expect((await post(ACAO)).status).toBe(401);
  const u = await createUser('Ana', 'ana@example.com', 'tres palavras juntas');
  if (u === 'taken') throw new Error('taken');
  await startSession(u.id, 'user');
  expect([(await post(ACAO)).status, (await get('local-1')).status]).toEqual([401, 401]);
  expect((await lerAvisos())[0].resolvido).toBeUndefined();
  await createAdmin('dono', 'uma senha bem comprida');
  await startSession('admin', 'admin');
  expect((await post(ACAO)).status).toBe(200);
  expect((await lerAvisos())[0].resolvido).toBeDefined();
  expect((await (await get('local-1')).json()).questao.correct).toBeGreaterThanOrEqual(0);
  expect((await get('../x')).status).toBe(404);
  expect((await post({ ...ACAO, id: 'questao:local-2' })).status).toBe(404);
  expect((await post({ ...ACAO, id: '../x' })).status).toBe(422);
  expect((await post({ ...ACAO, acao: 'ler' })).status).toBe(422);
});

it('solves, undoes and deletes one without touching the others', async () => {
  await mandar({ texto: 'sem imagem' });
  await mandar({ id: 'local-2' });
  await mudarAviso('questao:local-1', 'resolver');
  expect((await lerAvisos()).map(g => [g.alvo, !!g.resolvido])).toEqual([['questao:local-2', false], ['questao:local-1', true]]);
  await mudarAviso('questao:local-1', 'reabrir');
  expect((await lerAvisos()).find(g => g.alvo === 'questao:local-1')).toMatchObject({ motivos: { texto: 1 }, textos: [{ texto: 'sem imagem' }] });
  await mudarAviso('questao:local-1', 'apagar');
  expect((await lerAvisos()).map(g => g.alvo)).toEqual(['questao:local-2']);
  expect(await mudarAviso('constructor', 'apagar')).toBe(false);
});

it('the daily sweep takes what is old out of the record itself', async () => {
  const antes = Date.parse('2026-01-10T15:00:00Z');
  await mandar({}, antes);
  await varrerAvisos(antes + 10 * 86_400_000);
  expect(Object.keys((await getJSON<{ grupos: object }>('avisos.json'))!.grupos)).toHaveLength(1);
  await varrerAvisos(antes + 181 * 86_400_000);
  expect((await getJSON<{ grupos: object }>('avisos.json'))!.grupos).toEqual({});
});

it('says what each one is about', async () => {
  for (const x of [{ id: 'enem-2019-12-ingles' }, { id: 'local-3' }, { sobre: 'prova', id: 'enem-2023-dia1', motivo: 'link' }]) await mandar(x);
  expect(Object.fromEntries((await comNome(await lerAvisos())).map(g => [g.nome, g.href]))).toEqual({ 'ENEM 2019, questão 12, inglês': undefined, 'Questão nossa, 3': undefined, 'ENEM 2023, 1º dia': '/provas/enem/2023-dia1' });
});
