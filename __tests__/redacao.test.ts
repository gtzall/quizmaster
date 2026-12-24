const jar = new Map<string, string>();
jest.mock('next/headers', () => ({
  cookies: async () => ({
    get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined),
    set: (k: string, v: string) => void jar.set(k, v),
    delete: (k: string) => void jar.delete(k),
  }),
}));
jest.mock('next/cache', () => ({ unstable_cache: (f: () => unknown) => f, revalidateTag: () => undefined }));

import { randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DELETE as apagar, GET as uma } from '@/app/api/redacoes/[id]/route';
import { GET as todas, POST as guardar } from '@/app/api/redacoes/route';
import { DELETE as sair, GET as meusDados } from '@/app/api/auth/conta/route';
import { limiteDaFolha } from '@/lib/acervo/folha';
import { paraPagina } from '@/lib/acervo/pagina';
import { PROVAS, provaDe } from '@/lib/acervo/provas';
import { corpo, type Folha } from '@/lib/client/folhas';
import { COMPETENCIAS, ZEROS } from '@/lib/redacao/criterios';
import { redacaoSchema } from '@/lib/redacao/entrada';
import { linhasDe } from '@/lib/redacao/linhas';
import { comparar, destacar, MAX_TEXTO, PLANO_VAZIO, pontos, proximo, total, vazia, zeros } from '@/lib/redacao/regras';
import { TEMAS, temaDaProva } from '@/lib/redacao/temas';
import type { Redacao } from '@/lib/redacao/tipos';
import { createUser, startSession, type UserRecord } from '@/lib/server/auth';
import { MAX_REDACOES, redacoesDe } from '@/lib/server/redacoes';
import { list } from '@/lib/server/store';

const longo = Array.from({ length: 4 }, () => 'A sociedade brasileira precisa olhar para quem envelhece com respeito e garantia de direitos. '.repeat(6).trim()).join('\n');
const nova = (r: Partial<Redacao> = {}): Redacao => ({
  id: randomUUID(), tema: '2025', modo: 'tela', estado: 'feita', plano: PLANO_VAZIO, texto: longo, linhasNoPapel: null, letra: 80, limite: null,
  ms: 1000, criada: 1, mudada: 2, sim: [], notas: [160, 120, 120, 160, 80], de: null, prova: null, ...r,
});

describe('answer sheets', () => {
  it('from before there was an essay are handed in as they were, and the essay never goes with the answers', () => {
    const antiga: Folha = { id: 'x', prova: 'enem-2022-dia1', titulo: '', versao: 'Azul', aberta: 1, pausado: 0, pausaDesde: null, marcas: 'A..', voltar: [], ms: 5 };
    expect(corpo(antiga)).toMatchObject({ prova: 'enem-2022-dia1', marcas: 'A..', ms: 5 });
    expect(corpo({ ...antiga, redacao: 'abc' })).toEqual(corpo(antiga));
  });
});

describe('themes', () => {
  it('are official, one per exam, with the booklet, the page and the day they were read', () => {
    expect(new Set(TEMAS.map(t => t.id)).size).toBe(TEMAS.length);
    for (const t of TEMAS) {
      const provas = t.provas.map(id => provaDe(id)!);
      expect([t.id, provas.every(p => p?.comRedacao && p.ano === t.ano)]).toEqual([t.id, true]);
      expect(provas.flatMap(p => p.versoes.map(v => v.prova))).toContain(t.url);
      expect(new URL(t.url).host).toBe('download.inep.gov.br');
      expect(t.pagina).toBeGreaterThan(1);
      expect(t.lidoEm).toMatch(/^2026-\d\d-\d\d$/);
      expect(t.tema).not.toMatch(/[.“]$|^\s|\s$/);
    }
  });
  it('cover every ENEM of the collection that had an essay, once', () => {
    const com = PROVAS.filter(p => p.banca === 'enem' && p.comRedacao).map(p => p.id);
    expect(TEMAS.flatMap(t => t.provas).sort()).toEqual(com.sort());
    expect(new Set(TEMAS.map(t => t.ano)).size).toBe(18);
  });
});

describe('lines', () => {
  it('breaks whole words, starts a paragraph on a new line and ignores empty ones', () => {
    expect(linhasDe('')).toEqual([]);
    expect(linhasDe('\n \n')).toEqual([]);
    expect(linhasDe('um\n\n\ndois').map(l => l.trim())).toEqual(['um', 'dois']);
    const l = linhasDe(longo, 80);
    expect(Math.max(...l.map(x => x.length))).toBeLessThanOrEqual(80);
    expect(l.join(' ').split(/\s+/).filter(Boolean)).toEqual(longo.split(/\s+/));
  });
  it('takes fewer lines with smaller handwriting, and never loops on a huge word', () => {
    expect(linhasDe(longo, 97).length).toBeLessThan(linhasDe(longo, 65).length);
    expect(linhasDe('a'.repeat(200), 80).map(l => l.trim().length)).toEqual([80, 80, 40]);
  });
});

describe('score', () => {
  it('adds the five, and waits for all of them', () => {
    expect(total(nova())).toBe(640);
    expect(total(nova({ notas: [160, null, 0, 0, 0] }))).toBeNull();
    expect(total(nova({ notas: [200, 200, 200, 200, 200] }))).toBe(1000);
  });
  it('follows the handbook on the side of the theme and on human rights', () => {
    expect(pontos(nova({ notas: [200, 200, 200, 200, 200], sim: ['c2-tangencia'] }))).toEqual([200, 40, 40, 200, 40]);
    expect(pontos(nova({ sim: ['c5-direitos'] }))[4]).toBe(0);
  });
  it('is zero for any official reason, up to seven lines among them', () => {
    expect(total(nova({ sim: ['z-nome'] }))).toBe(0);
    // Level 0 in II is a zero for the whole essay, once the five are marked.
    expect(total(nova({ notas: [200, 0, 200, 200, 200] }))).toBe(0);
    expect(total(nova({ notas: [200, 0, null, 200, 200] }))).toBeNull();
    expect(zeros(nova({ texto: 'curto' })).map(z => z.id)).toEqual(['z-linhas']);
    expect([7, 8].map(n => total(nova({ modo: 'papel', linhasNoPapel: n })))).toEqual([0, 640]);
  });
  it('says what to train: the lowest competency and what it still answers with a no', () => {
    const p = proximo(nova({ sim: ['c5-acao', 'c5-agente'] }))!;
    expect([p.i, p.faltou.map(q => q.id)]).toEqual([4, ['c5-meio', 'c5-efeito', 'c5-detalhe']]);
    expect(proximo(nova({ notas: [200, 200, 200, 200, 200] }))).toBeNull();
  });
  it('has five competencies with six levels, and no id twice', () => {
    expect(COMPETENCIAS.map(c => c.niveis.length)).toEqual([6, 6, 6, 6, 6]);
    const ids = [...COMPETENCIAS.flatMap(c => c.perguntas), ...ZEROS].map(x => x.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

it('points at pieces of the text without changing it', () => {
  for (const l of ['longas', 'tema', 'primeiras', 'repetidas', 'final'] as const) expect(destacar(longo, l, TEMAS[1].tema).map(p => p.map(x => x.t).join('')).join('\n')).toBe(longo);
  expect(destacar('O idoso sofre.', 'tema', 'Direitos dos idosos').flat().filter(x => x.on).map(x => x.t)).toEqual(['idoso']);
});

it('compares two versions and gives both back', () => {
  const [a, b] = ['A casa é azul.\nFim da história.', 'A casa era azul clara.\nFim.'];
  const d = comparar(a, b);
  const so = (c: string) => d.filter(x => x.como === 'igual' || x.como === c).map(x => x.t).join('').replace(/\s+/g, ' ');
  expect(so('entrou')).toBe(b.replace(/\s+/g, ' '));
  expect(d.filter(x => x.como === 'saiu').map(x => x.t.trim())).toEqual(['é azul.', 'Fim da história.']);
});

describe('the exam with the essay', () => {
  it('uses the official time with it, an hour less without it, and leaves older sheets as they were', () => {
    const p = paraPagina(provaDe('enem-2025-dia1')!);
    expect(p.tema?.id).toBe('2025');
    expect([limiteDaFolha(p, randomUUID()), limiteDaFolha(p, null), limiteDaFolha(p, undefined)]).toEqual([330, 270, 330]);
  });
  it('is offered only where the theme was confirmed', () => {
    expect(paraPagina(provaDe('enem-2025-dia2')!).tema).toBeNull();
    expect(paraPagina(PROVAS.find(p => p.banca === 'provao' && p.comRedacao)!).tema).toBeNull();
    expect(temaDaProva('enem-2022-dia1-digital')?.id).toBe('2022');
  });
});

it('refuses what is not an essay of this site', () => {
  const ok = (r: object) => redacaoSchema.safeParse({ ...nova(), ...r }).success;
  expect(ok({})).toBe(true);
  for (const r of [{ texto: 'a'.repeat(MAX_TEXTO + 1) }, { tema: '1998' }, { notas: [30, 0, 0, 0, 0] }, { notas: [0] }, { sim: ['outra'] }, { id: '../x' }, { linhasNoPapel: -1 }, { plano: { tese: 'a'.repeat(700), arg1: '', arg2: '', proposta: '' } }]) expect([r, ok(r)]).toEqual([r, false]);
});

it('knows an essay nobody started', () => {
  const r = nova({ estado: 'escrevendo', texto: ' ' });
  expect([vazia(r), vazia({ ...r, texto: 'a' }), vazia({ ...r, plano: { ...PLANO_VAZIO, tese: 'x' } })]).toEqual([true, false, false]);
});

describe('in the account', () => {
  let dir: string;
  beforeAll(() => {
    delete process.env.BLOB_READ_WRITE_TOKEN;
    dir = mkdtempSync(path.join(tmpdir(), 'qm-redacao-'));
    process.env.QM_DATA_DIR = dir;
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  const pessoa = async (n: string) => (await createUser(n, `${n}@teste.com`, 'senha-de-teste')) as UserRecord;
  const entrar = (u: UserRecord) => startSession(u.id, 'user');
  const post = async (redacao: Redacao, base: number) => {
    const r = await guardar(new Request('http://x/api/redacoes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ redacao, base }) }));
    return { status: r.status, ...((await r.json()) as Record<string, unknown>) };
  };
  const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
  const req = new Request('http://x');

  it('asks for a session everywhere', async () => {
    jar.clear();
    expect([(await todas()).status, (await post(nova(), 0)).status, (await uma(req, ctx('x'))).status, (await apagar(req, ctx('x'))).status]).toEqual([401, 401, 401, 401]);
  });

  it('keeps each essay with its author, encrypted, and never on top of a newer copy', async () => {
    const [ana, bia] = [await pessoa('ana'), await pessoa('bia')];
    const r = nova({ texto: 'Um segredo meu.' });
    await entrar(ana);
    expect(await post(r, 0)).toEqual({ status: 200, rev: 1 });
    // The same change again, as when the answer was lost.
    expect(await post(r, 0)).toEqual({ status: 200, rev: 1 });
    expect(await post({ ...r, mudada: 3 }, 1)).toEqual({ status: 200, rev: 2 });
    expect(await post({ ...r, mudada: 4, texto: 'De outro aparelho' }, 1)).toMatchObject({ conflito: { rev: 2, redacao: { texto: 'Um segredo meu.' } } });
    const [arquivo] = await list('redacoes/');
    expect(readFileSync(path.join(dir, arquivo), 'utf8')).not.toContain('segredo');

    await entrar(bia);
    expect(await (await todas()).json()).toEqual({ redacoes: [] });
    expect(await (await uma(req, ctx(r.id))).json()).toEqual({ guardada: null });
    await apagar(req, ctx(r.id));
    // An id of someone else only ever writes in the list of who sent it.
    expect(await post({ ...r, texto: 'Da Bia' }, 0)).toEqual({ status: 200, rev: 1 });
    expect((await redacoesDe(ana.id))[0].redacao.texto).toBe('Um segredo meu.');

    await entrar(ana);
    await apagar(req, ctx(r.id));
    expect(await redacoesDe(ana.id)).toEqual([]);
    // A late save of another device does not bring it back by itself.
    expect(await post({ ...r, mudada: 9 }, 2)).toEqual({ status: 200, apagada: true });
  });

  it('has a limit, comes in the copy of the data and leaves with the account', async () => {
    const cid = await pessoa('cid');
    await entrar(cid);
    for (let i = 0; i < MAX_REDACOES; i++) await post(nova(), 0);
    expect((await post(nova(), 0)).status).toBe(409);
    expect(await redacoesDe(cid.id)).toHaveLength(MAX_REDACOES);
    expect(await (await meusDados()).text()).toContain('sociedade brasileira');
    const r = await sair(new Request('http://x/api/auth/conta', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: 'senha-de-teste' }) }));
    expect(r.status).toBe(200);
    expect(await redacoesDe(cid.id)).toEqual([]);
  });
});
