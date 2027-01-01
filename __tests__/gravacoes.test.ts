/** @jest-environment node */
/** How many times the store is written to by what people do most. On Blob every write counts against a monthly quota. */
const jar = new Map<string, string>();
jest.mock('next/headers', () => ({
  cookies: async () => ({
    get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined),
    set: (k: string, v: string) => void jar.set(k, v),
    delete: (k: string) => void jar.delete(k),
  }),
}));
jest.mock('next/cache', () => ({ unstable_cache: (f: () => unknown) => f, revalidateTag: () => undefined }));
jest.mock('@/lib/server/backends/disk', () => ({ __esModule: true, ...jest.requireActual('@/lib/server/backends/disk') }));

import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { POST as guardar } from '@/app/api/redacoes/route';
import { POST as historico } from '@/app/api/progress/route';
import { POST as corrigirFolha } from '@/app/api/provas/corrigir/route';
import { POST as minhas } from '@/app/api/provas/minhas/route';
import { POST as entregar } from '@/app/api/rodadas/entregar/route';
import { provaDe } from '@/lib/acervo/provas';
import { horaDeMandar, OLHAR_MS, SO_TEMPO_MS } from '@/lib/redacao/envio';
import { PLANO_VAZIO } from '@/lib/redacao/regras';
import type { Redacao } from '@/lib/redacao/tipos';
import { LOCAL_QUESTIONS } from '@/lib/questions/local';
import * as disk from '@/lib/server/backends/disk';
import { createUser, startSession } from '@/lib/server/auth';
import { redacoesDe } from '@/lib/server/redacoes';
import { openRound } from '@/lib/server/rounds';

let dir: string;
beforeAll(() => {
  delete process.env.BLOB_READ_WRITE_TOKEN;
  dir = mkdtempSync(path.join(tmpdir(), 'qm-gravacoes-'));
  process.env.QM_DATA_DIR = dir;
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

let writes = 0;
beforeEach(() => {
  const real = disk.write;
  jest.spyOn(disk, 'write').mockImplementation((...a) => {
    if (a[0] !== 'uso.json') writes++; // the day's totals are one write every ten minutes for everybody
    return real(...a);
  });
});
afterEach(() => jest.restoreAllMocks());

let n = 0;
async function entrar() {
  const u = await createUser('Pessoa Teste', `g${++n}@example.com`, 'senha-de-teste');
  if (u === 'taken') throw new Error('unexpected');
  await startSession(u.id, 'user');
  writes = 0;
  return u;
}
const post = (body: unknown) => new Request('http://x/api', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

const MIN = 60_000;
type Passo = { t: number; que: 'tecla' | 'sai' };
/** An hour of someone writing: bursts of keys, stops to think, and eight looks at another tab. Always the same hour. */
function umaHora(semParar = false): Passo[] {
  let semente = 7;
  const entre = (a: number, b: number) => Math.round(a + ((semente = (semente * 48271) % 2147483647) / 2147483647) * (b - a));
  const passos: Passo[] = [];
  let saidas = 1;
  for (let t = 1000; t < 60 * MIN; ) {
    const fim = semParar ? 60 * MIN : t + entre(5000, 40_000);
    for (; t < Math.min(fim, 60 * MIN); t += entre(150, 600)) passos.push({ t, que: 'tecla' });
    const sorte = entre(0, 100);
    t += sorte < 70 ? entre(3000, 12_000) : sorte < 95 ? entre(15_000, 45_000) : entre(60_000, 180_000);
    if (!semParar && t > saidas * 7 * MIN) {
      saidas++;
      passos.push({ t, que: 'sai' });
      t += entre(5000, 30_000);
    }
  }
  return [...passos, { t: 60 * MIN, que: 'sai' }];
}

/** The page writes at the moments `regra` says, through the real route. Gives the most the account was ever behind. */
async function escrever(passos: Passo[], regra: 'antes' | 'agora') {
  const inicio = Date.UTC(2027, 0, 5, 12);
  const r: Redacao = { id: randomUUID(), tema: '2025', modo: 'tela', estado: 'escrevendo', plano: PLANO_VAZIO, texto: '', linhasNoPapel: null, letra: 80, limite: null, ms: 0, criada: inicio, mudada: inicio, sim: [], notas: [null, null, null, null, null], de: null, prova: null };
  let [base, suja, emDia, desde, atraso] = [0, false, inicio, 0, 0];
  const mandar = async (t: number) => {
    if (!suja) return;
    const res = await guardar(post({ redacao: r, base }));
    base = ((await res.json()) as { rev: number }).rev;
    atraso = Math.max(atraso, t - desde);
    [suja, emDia] = [false, t];
  };
  const mudar = (t: number) => {
    if (!suja) desde = t;
    suja = true;
    r.mudada = Math.max(t, r.mudada + 1);
  };
  let [tique, parou] = [inicio + OLHAR_MS, Infinity];
  for (const p of passos) {
    const t = inicio + p.t;
    // What the timers did since the step before. 2.5 s without a key was enough, and 20 s in any case.
    while (Math.min(tique, parou) < t) {
      const x = Math.min(tique, parou);
      if (x === parou) {
        parou = Infinity;
        await mandar(x);
      } else {
        tique += OLHAR_MS;
        if (regra === 'antes' || (suja && horaDeMandar({ mexida: r.mudada, emDia, naConta: base > 0, falhou: false }, x))) await mandar(x);
      }
    }
    if (p.que === 'tecla') {
      r.texto = (r.texto + 'a').slice(-3000);
      mudar(t);
      if (regra === 'antes') parou = t + 2500;
    } else {
      // The time on the clock used to count as a change each time the page was left.
      if (regra === 'antes' || t - r.mudada >= SO_TEMPO_MS) mudar(t);
      await mandar(t);
    }
  }
  return { r, atraso };
}

describe('an essay of one hour', () => {
  const conta = async (passos: Passo[], regra: 'antes' | 'agora') => {
    const u = await entrar();
    const { r, atraso } = await escrever(passos, regra);
    // Nothing is missing in the end.
    expect((await redacoesDe(u.id))[0].redacao).toEqual(r);
    return { writes, atraso };
  };
  it('writes a tenth of what it did, and the account is never more than about five minutes behind', async () => {
    const [antes, agora] = [await conta(umaHora(), 'antes'), await conta(umaHora(), 'agora')];
    const [antesSemParar, semParar] = [await conta(umaHora(true), 'antes'), await conta(umaHora(true), 'agora')];
    if (process.env.QM_MEDIR) console.log(JSON.stringify({ antes, agora, antesSemParar, semParar }));
    expect(antes.writes).toBeGreaterThan(100);
    expect(agora.writes).toBeLessThanOrEqual(28);
    expect(semParar.writes).toBeLessThanOrEqual(14);
    for (const x of [agora, semParar]) expect(x.atraso).toBeLessThanOrEqual(5 * MIN + OLHAR_MS);
  }, 60_000);

  it('goes at once the first time and after a failure, and waits otherwise', () => {
    const e = { mexida: 0, emDia: 0, naConta: true, falhou: false };
    expect(horaDeMandar({ ...e, naConta: false }, 1)).toBe(true);
    expect(horaDeMandar({ ...e, falhou: true }, 1)).toBe(true);
    expect(horaDeMandar(e, 2 * MIN)).toBe(false);
    expect(horaDeMandar(e, 3 * MIN)).toBe(true);
    expect(horaDeMandar({ ...e, mexida: 3 * MIN - 1000 }, 3 * MIN)).toBe(false);
    expect(horaDeMandar({ ...e, mexida: 5 * MIN }, 5 * MIN)).toBe(true);
  });
});

it('an exam of 45 questions is two writes: the points and the history', async () => {
  const u = await entrar();
  const questions = Array.from({ length: 45 }, (_, i) => ({ ...LOCAL_QUESTIONS[i % LOCAL_QUESTIONS.length], id: `local-${i}` }));
  const { ticket } = openRound({ uid: u.id, mode: 'prova', label: 'Prova', questions });
  expect(writes).toBe(0);
  const hand = () => entregar(post({ ticket, answers: questions.map(q => q.correct) }));
  expect(await (await hand()).json()).toMatchObject({ correct: 45, score: { counted: true } });
  const attempt = { id: 'tentativa1', mode: 'prova', label: 'Prova', total: 45, correct: 45, durationMs: 1000, at: new Date().toISOString() };
  expect((await historico(post({ attempts: [attempt] }))).status).toBe(200);
  expect(writes).toBe(2);
  // Sent again because the answer got lost: nothing new, nothing written.
  await hand();
  expect(await (await historico(post({ attempts: [attempt] }))).json()).toEqual({ saved: 1, total: 1 });
  expect(writes).toBe(2);
});

it('an official answer sheet is written once, also when the page brings it again', async () => {
  await entrar();
  const p = provaDe('fuvest-2024-fase1')!;
  const marcas = 'A'.repeat(p.versoes[0].chave.length);
  const id = randomUUID();
  const { certas, total } = (await (await corrigirFolha(post({ id, prova: p.id, versao: p.versoes[0].nome, marcas, ms: 1000, look: 'nerd' }))).json()) as { certas: number; total: number };
  expect(writes).toBe(1);
  const feita = { id, prova: p.id, versao: p.versoes[0].nome, certas, total, ms: 1000, em: new Date().toISOString(), erradas: [] };
  expect((await minhas(post({ feitas: [feita] }))).status).toBe(200);
  expect(writes).toBe(1);
});
