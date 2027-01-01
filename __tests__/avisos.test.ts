jest.mock('next/cache', () => ({ unstable_cache: (f: () => unknown) => f, revalidateTag: () => undefined }));
jest.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined, set: () => undefined, delete: () => undefined }) }));

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { POST } from '@/app/api/avisos/route';
import { PROVAS } from '@/lib/acervo/provas';
import { ondeDaRodada, semContato } from '@/lib/avisos';
import { avisar, avisoSchema, DIAS, DIAS_RESOLVIDO, existe, lerAvisos, MAX_GRUPOS, MAX_POR_DIA, MAX_TEXTOS, type Aviso } from '@/lib/server/avisos';
import { getJSON, putJSON } from '@/lib/server/store';

const root = mkdtempSync(path.join(tmpdir(), 'qm-a-'));
beforeEach(() => {
  delete process.env.BLOB_READ_WRITE_TOKEN;
  process.env.QM_DATA_DIR = mkdtempSync(path.join(root, 'd-'));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

const DIA = 86_400_000;
const AGORA = Date.parse('2027-01-10T15:00:00Z');
const base = { sobre: 'questao', id: 'enem-2019-12', motivo: 'gabarito', onde: 'treino', versao: '2.0.0+abc1234' };
const um = (mais: object = {}) => avisoSchema.parse({ ...base, ...mais }) as Aviso;
const post = (corpo: unknown, tipo = 'application/json') => POST(new Request('http://localhost/api/avisos', { method: 'POST', headers: { 'content-type': tipo }, body: JSON.stringify(corpo) }));

describe('what a report may say', () => {
  it('takes the ready reasons of a question and of an exam, and nothing else', () => {
    const ok = (x: object) => avisoSchema.safeParse({ ...base, ...x }).success;
    expect(ok({})).toBe(true);
    expect(ok({ sobre: 'prova', id: 'ita-2015-fisica', motivo: 'link', onde: 'cartao' })).toBe(true);
    for (const x of [{ motivo: 'link' }, { motivo: 'xingar' }, { onde: '/conta' }, { id: '../admin/account' }, { id: 'otdb-1abc' }, { sobre: 'usuario' }, { versao: '<b>' }, { texto: 'a'.repeat(301) }, { numero: 3 }]) expect([x, ok(x)]).toEqual([x, false]);
    // A field that says who it is does not get through, even if a page sends it one day.
    for (const x of [{ userId: 'u1' }, { email: 'a@a.com' }, { nome: 'Ana' }]) expect([x, ok(x)]).toEqual([x, false]);
  });

  it('takes e-mails, phones and odd characters out of the text', () => {
    expect(um({ texto: 'me chama: ana.b@escola.com.br ou (11) 98765-4321 ou 11987654321\u202e' }).texto).toBe('me chama: [e-mail apagado] ou [telefone apagado] ou [telefone apagado]');
    for (const t of ['A conta dá 12 345 678 e não 90.', 'v = 3 x 10^8 m/s, 2019', 'R$ 1.234.567,89']) expect(semContato(t)).toBe(t);
  });

  it('knows what the site has', async () => {
    const p = PROVAS.find(x => x.versoes.length > 1)!;
    const fim = p.de + p.versoes[0].chave.length - 1;
    const prova = (x: object) => existe(um({ sobre: 'prova', id: p.id, onde: 'prova', ...x }));
    expect(await Promise.all([existe(um()), existe(um({ id: 'local-1' })), prova({}), prova({ versaoDaProva: p.versoes[1].nome, numero: fim })])).toEqual([true, true, true, true]);
    expect(await Promise.all([existe(um({ id: 'enem-1999-1' })), existe(um({ id: 'enem-2019-181' })), existe(um({ id: 'local-999' })), existe(um({ id: `user-${'a'.repeat(16)}-0` })), prova({ id: 'ita-1900-x' }), prova({ versaoDaProva: 'Roxo' }), prova({ numero: fim + 1 })])).toEqual(Array(7).fill(false));
  });

  it('names the place from the round', () => {
    expect(['treino', 'revisao', 'favoritas', 'quiz-abc', 'desafio-x', 'constructor'].map(ondeDaRodada)).toEqual(['treino', 'revisao', 'favoritas', 'quiz', 'desafio', 'treino']);
  });
});

describe('keeping them', () => {
  it('puts reports of the same question together, and counts exam questions apart', async () => {
    await avisar(um({ texto: 'É a C.' }), AGORA);
    await avisar(um({ onde: 'resultado' }), AGORA);
    await avisar(um({ motivo: 'texto', versao: '2.0.1' }), AGORA + DIA);
    for (const numero of [45, 45, 46]) await avisar(um({ sobre: 'prova', id: 'enem-2023-dia1', onde: 'cartao', versaoDaProva: 'Azul', numero }), AGORA);
    const [a, b] = await lerAvisos(AGORA + DIA);
    expect(a).toEqual({ alvo: 'questao:enem-2019-12', motivos: { gabarito: 2, texto: 1 }, quais: {}, textos: [{ motivo: 'gabarito', texto: 'É a C.', em: '2027-01-10' }], ondes: ['treino', 'resultado'], versao: '2.0.1', desde: '2027-01-10', ultimo: '2027-01-11' });
    expect(b.quais).toEqual({ 'Azul, questão 45': 2, 'Azul, questão 46': 1 });
  });

  it('keeps only the last texts of a question, and goes on counting', async () => {
    for (let i = 0; i < MAX_TEXTOS + 3; i++) await avisar(um({ texto: `t${i}` }), AGORA);
    const [g] = await lerAvisos(AGORA);
    expect(g.textos).toHaveLength(MAX_TEXTOS);
    expect(g.textos[0].texto).toBe(`t${MAX_TEXTOS + 2}`);
    expect(g.motivos.gabarito).toBe(MAX_TEXTOS + 3);
  });

  it('stops at a number a day, and at a number of groups, giving up solved ones first', async () => {
    const grupo = (i: number, mais = {}) => [`questao:enem-2009-${i}`, { alvo: `questao:enem-2009-${i}`, motivos: { outro: 1 }, quais: {}, textos: [], ondes: [], versao: '1', desde: '2027-01-09', ultimo: '2027-01-09', ...mais }];
    const cheia = (mais = {}) => Object.fromEntries(Array.from({ length: MAX_GRUPOS }, (_, i) => grupo(i, i === 7 ? mais : {})));
    await putJSON('avisos.json', { grupos: {}, hoje: { dia: '2027-01-10', n: MAX_POR_DIA } });
    expect(await avisar(um(), AGORA)).toBe(false);
    expect(await avisar(um(), AGORA + DIA)).toBe(true);
    await putJSON('avisos.json', { grupos: cheia(), hoje: { dia: '2027-01-10', n: 0 } });
    expect(await avisar(um(), AGORA)).toBe(false);
    expect(await avisar(um({ id: 'enem-2009-3' }), AGORA)).toBe(true);
    await putJSON('avisos.json', { grupos: cheia({ resolvido: '2027-01-09' }), hoje: { dia: '2027-01-10', n: 0 } });
    expect(await avisar(um(), AGORA)).toBe(true);
    const ids = (await lerAvisos(AGORA)).map(g => g.alvo);
    expect(ids).toHaveLength(MAX_GRUPOS);
    expect(ids).not.toContain('questao:enem-2009-7');
  });

  it('forgets what is past its time, and opens again what was solved and came back', async () => {
    await avisar(um({ texto: 'velho' }), AGORA);
    await avisar(um({ texto: 'novo' }), AGORA + 100 * DIA);
    expect((await lerAvisos(AGORA + (DIAS + 1) * DIA))[0].textos.map(t => t.texto)).toEqual(['novo']);
    expect(await lerAvisos(AGORA + (100 + DIAS + 1) * DIA)).toEqual([]);
    const caixa = (await getJSON<{ grupos: Record<string, object> }>('avisos.json'))!;
    await putJSON('avisos.json', { ...caixa, grupos: { 'questao:enem-2019-12': { ...caixa.grupos['questao:enem-2019-12'], resolvido: '2027-04-21' } } });
    expect(await lerAvisos(Date.parse('2027-04-21T15:00:00Z') + (DIAS_RESOLVIDO + 1) * DIA)).toEqual([]);
    await avisar(um(), Date.parse('2027-04-25T15:00:00Z'));
    const [g] = await lerAvisos(Date.parse('2027-04-25T15:00:00Z'));
    expect(g).toMatchObject({ voltou: true });
    expect(g.resolvido).toBeUndefined();
  });
});

describe('the address anyone can call', () => {
  it('keeps nothing that says who sent it, and refuses what it does not know', async () => {
    expect((await post({ ...base, texto: 'falta a figura' })).status).toBe(201);
    expect(Object.keys((await lerAvisos())[0]).sort()).toEqual(['alvo', 'desde', 'motivos', 'ondes', 'quais', 'textos', 'ultimo', 'versao']);
    expect((await post({ ...base, id: 'enem-2019-999' })).status).toBe(404);
    expect((await post({ ...base, motivo: 'x' })).status).toBe(422);
    expect((await post(base, 'text/plain')).status).toBe(415);
  });
  it('stops a flood from one address', async () => {
    const status: number[] = [];
    for (let i = 0; i < 42; i++) status.push((await post(base)).status);
    expect(status.at(-1)).toBe(429);
  });
});
