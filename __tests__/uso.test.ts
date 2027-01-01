jest.mock('next/cache', () => ({ unstable_cache: (f: () => unknown) => f, revalidateTag: () => undefined }));
const jar = new Map<string, string>();
jest.mock('next/headers', () => ({ cookies: async () => ({ get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined), set: (k: string, v: string) => void jar.set(k, v), delete: (k: string) => void jar.delete(k) }) }));
// A plain copy, so the writes can be watched and made to fail.
jest.mock('@/lib/server/backends/disk', () => ({ __esModule: true, ...jest.requireActual('@/lib/server/backends/disk') }));

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { POST as signup } from '@/app/api/auth/signup/route';
import { GET as questions } from '@/app/api/questions/route';
import { POST as check } from '@/app/api/rodadas/conferir/route';
import { POST as finish } from '@/app/api/rodadas/entregar/route';
import { POST as corrigir } from '@/app/api/provas/corrigir/route';
import { POST } from '@/app/api/uso/route';
import { PROVAS } from '@/lib/acervo/provas';
import { dayOf, shiftDay } from '@/lib/game/ranking';
import { contar, DIAS_DE_USO, ESPERA_MS, gravarUso, lerUso, MAX_NO_DIA } from '@/lib/server/uso';
import * as disk from '@/lib/server/backends/disk';
import { getJSON, list, putJSON } from '@/lib/server/store';
import type { Dia } from '@/lib/uso';

const root = mkdtempSync(path.join(tmpdir(), 'qm-u-'));
const casa = globalThis as { __qmUso?: { relogio?: NodeJS.Timeout } };
beforeEach(() => {
  delete process.env.BLOB_READ_WRITE_TOKEN;
  process.env.QM_DATA_DIR = mkdtempSync(path.join(root, 'd-'));
  clearTimeout(casa.__qmUso?.relogio);
  delete casa.__qmUso;
  jar.clear();
});
afterEach(() => {
  jest.restoreAllMocks();
  clearTimeout(casa.__qmUso?.relogio);
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

const DIA = 86_400_000;
const AGORA = Date.parse('2027-01-10T15:00:00Z');
const req = (corpo: unknown) => new Request('http://localhost/api', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
const assentar = () => new Promise(r => setTimeout(r, 30));
const hoje = async (): Promise<Dia> => {
  await assentar();
  await gravarUso();
  return (await lerUso()).at(-1)!;
};

describe('writing little', () => {
  it('holds the starts in memory, and the end of something writes them together, once every ten minutes', async () => {
    const escritas = jest.spyOn(disk, 'write');
    for (let i = 0; i < 20; i++) contar(['rodadas'], AGORA);
    await assentar();
    expect(escritas).not.toHaveBeenCalled();
    contar(['terminadas'], AGORA + 1000);
    await assentar();
    expect(escritas).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 30; i++) contar(['rodadas', 'terminadas'], AGORA + 2000 + i);
    await assentar();
    expect(escritas).toHaveBeenCalledTimes(1);
    contar(['rodadas'], AGORA + 2000 + ESPERA_MS);
    await assentar();
    expect(escritas).toHaveBeenCalledTimes(2);
    expect((await lerUso(1, AGORA))[0]).toMatchObject({ rodadas: 51, terminadas: 31 });
  });

  it('goes back to memory when the store fails', async () => {
    contar(['provas'], AGORA);
    jest.spyOn(disk, 'write').mockRejectedValueOnce(new Error('store is down'));
    await expect(gravarUso(AGORA)).rejects.toThrow('down');
    contar(['provas'], AGORA);
    await gravarUso(AGORA);
    expect((await lerUso(1, AGORA))[0]).toMatchObject({ provas: 2 });
  });

  it('keeps each day apart, tells not measured from zero, and forgets old days', async () => {
    contar(['contas'], AGORA);
    contar(['contas'], AGORA + 2 * DIA);
    await assentar();
    await gravarUso(AGORA + 2 * DIA);
    expect((await lerUso(4, AGORA + 2 * DIA)).map(d => (d.medido ? d.contas : null))).toEqual([null, 1, 0, 1]);
    contar(['contas'], AGORA + (DIAS_DE_USO + 1) * DIA);
    await assentar();
    await gravarUso(AGORA + (DIAS_DE_USO + 1) * DIA);
    expect(Object.keys((await getJSON<{ dias: object }>('uso.json'))!.dias)).toEqual(['2027-01-12', dayOf(AGORA + (DIAS_DE_USO + 1) * DIA)]);
  });

  it('has a ceiling for a day', async () => {
    await putJSON('uso.json', { desde: '2027-01-10', dias: { '2027-01-10': { rodadas: MAX_NO_DIA } } });
    contar(['rodadas'], AGORA);
    await gravarUso(AGORA);
    expect((await lerUso(1, AGORA))[0]).toMatchObject({ rodadas: MAX_NO_DIA });
  });
});

describe('the address the browser calls', () => {
  it('counts one of two things, and takes neither a number nor who it was', async () => {
    expect((await POST(req({ o: 'provas' }))).status).toBe(200);
    expect((await POST(req({ o: 'redacoes' }))).status).toBe(200);
    for (const x of [{ o: 'contas' }, { o: 'rodadas' }, { o: 'provas', n: 50 }, { o: 'provas', uid: 'x' }, {}]) expect((await POST(req(x))).status).toBe(422);
    expect(await hoje()).toMatchObject({ provas: 1, redacoes: 1, contas: 0 });
  });
  it('stops a flood from one address', async () => {
    let ultimo = 200;
    for (let i = 0; i < 125; i++) ultimo = (await POST(req({ o: 'provas' }))).status;
    expect(ultimo).toBe(429);
    const d = await hoje();
    expect(d.medido && d.provas).toBeLessThanOrEqual(120);
  });
});

describe('what the server counts by itself', () => {
  type Aberta = { ticket: string; questions: { id: string }[] };
  const abrir = async () => (await (await questions(new Request('http://localhost/api/questions?source=primeiras&mode=treino&parte=0&count=2'))).json()) as Aberta;
  const fazer = async () => {
    const r = await abrir();
    const { receipt } = (await (await check(req({ ticket: r.ticket, index: 0, choice: 0 }))).json()) as { receipt: string };
    const entrega = { ticket: r.ticket, receipts: [receipt] };
    await finish(req(entrega));
    return entrega;
  };

  it('rounds: started when served, finished once even if sent twice, and not without an answer', async () => {
    const entrega = await fazer();
    await finish(req(entrega));
    const vazia = await abrir();
    await finish(req({ ticket: vazia.ticket, receipts: [] }));
    await finish(req({ ticket: 'x'.repeat(40), receipts: [] }));
    expect(await hoje()).toMatchObject({ rodadas: 2, terminadas: 1, ativas: 0, voltaram: 0 });
  });

  it('accounts: who studied today counts once, and as back only when there was a round yesterday', async () => {
    const conta = async (email: string) => {
      jar.clear();
      return ((await (await signup(req({ name: 'Ana', email, password: 'tres palavras juntas' }))).json()) as { user: { id: string } }).user.id;
    };
    await conta('nova@example.com');
    await fazer();
    await fazer();
    const ontem = await conta('ontem@example.com');
    await fazer();
    // The same person, as if the round above had been yesterday.
    const p = (await getJSON<{ days: Record<string, number> }>(`jogadores/${ontem}.json`))!;
    await putJSON(`jogadores/${ontem}.json`, { ...p, days: { [shiftDay(dayOf(Date.now()), -1)]: 0 } });
    await fazer();
    expect(await hoje()).toMatchObject({ contas: 2, terminadas: 4, ativas: 3, voltaram: 1 });
    expect(JSON.stringify(await getJSON('uso.json'))).not.toContain(ontem);
    expect((await list('uso')).length).toBe(1);
  });

  it('official exams: one sheet counts once, and going over the mistakes does not', async () => {
    const p = PROVAS.find(x => x.banca === 'ita' && !x.versoes[0].linguas)!;
    const folha = { id: 'folha-de-teste-1', prova: p.id, versao: p.versoes[0].nome, marcas: '.'.repeat(p.versoes[0].chave.length), ms: 1000, look: 'nerd' };
    expect((await corrigir(req(folha))).status).toBe(200);
    await corrigir(req(folha));
    await corrigir(req({ ...folha, id: 'folha-de-teste-2', so: [p.de] }));
    expect(await hoje()).toMatchObject({ entregues: 1 });
  });
});
