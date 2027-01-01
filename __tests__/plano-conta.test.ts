jest.mock('next/cache', () => ({ unstable_cache: (f: () => unknown) => f, revalidateTag: () => undefined }));
const jar = new Map<string, string>();
jest.mock('next/headers', () => ({ cookies: async () => ({ get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined), set: (k: string, v: string) => void jar.set(k, v), delete: (k: string) => void jar.delete(k) }) }));

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { POST as signup } from '@/app/api/auth/signup/route';
import { GET, POST } from '@/app/api/plano/route';
import { acertarPlano, guardarPlano, planoDaqui, planoPorLevar, sairDoPlano } from '@/lib/client/plano';
import { qualFica, SEM_HORA, type Plano } from '@/lib/plano';
import { getUser } from '@/lib/server/auth';
import { deleteAccount, everythingOf } from '@/lib/server/leave';
import { juntarPlano, planoDe } from '@/lib/server/plano';

const root = mkdtempSync(path.join(tmpdir(), 'qm-pl-'));
const caixa = new Map<string, string>();
Object.assign(globalThis, { localStorage: { getItem: (k: string) => caixa.get(k) ?? null, setItem: (k: string, v: string) => void caixa.set(k, v), removeItem: (k: string) => void caixa.delete(k) }, window: globalThis });

const post = (corpo: unknown) => POST(new Request('http://localhost/api/plano', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }));
let semRede = false;
let pedidos = 0;
/** The browser half talks to the real route, with no network between them. */
globalThis.fetch = (async (_: string, o: RequestInit) => {
  pedidos++;
  if (semRede) throw new TypeError('offline');
  return o.method === 'POST' ? post(JSON.parse(o.body as string)) : GET();
}) as typeof fetch;

const conta = async (email = 'ana@example.com') => {
  jar.clear();
  const r = await signup(new Request('http://localhost/api', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Ana', email, password: 'tres palavras juntas' }) }));
  return ((await r.json()) as { user: { id: string } }).user.id;
};
beforeEach(() => {
  delete process.env.BLOB_READ_WRITE_TOKEN;
  process.env.QM_DATA_DIR = mkdtempSync(path.join(root, 'd-'));
  jar.clear();
  caixa.clear();
  semRede = false;
  pedidos = 0;
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

const ITA: Plano = { meta: 'ita', semanas: '26', desde: '2026-11-02' };
const ENEM: Plano = { meta: 'enem', semanas: '13', desde: '2026-12-07' };
const [CEDO, TARDE] = ['2026-12-01T10:00:00.000Z', '2026-12-20T10:00:00.000Z'];

describe('which plan stays', () => {
  it('the one changed last, and the one of the account in a tie', () => {
    const c = { plano: ITA, em: CEDO };
    expect(qualFica(c, { plano: ENEM, em: TARDE }).plano).toEqual(ENEM);
    expect(qualFica({ plano: ITA, em: TARDE }, { plano: ENEM, em: CEDO }).plano).toEqual(ITA);
    expect(qualFica(c, { plano: ENEM, em: CEDO }).plano).toEqual(ITA);
    expect(qualFica(null, { plano: ENEM, em: SEM_HORA }).plano).toEqual(ENEM);
  });
  it('a stopped plan is a change too, and the one left out is told', async () => {
    await juntarPlano('u', { plano: ITA, em: CEDO });
    expect(await juntarPlano('u', { plano: null, em: TARDE })).toMatchObject({ plano: null, outro: ITA });
    expect(await juntarPlano('u', { plano: ITA, em: CEDO })).toMatchObject({ plano: null, outro: ITA });
    expect(await planoDe('u')).toEqual({ plano: null, em: TARDE });
  });
  it('a clock that runs ahead does not win over what comes after', async () => {
    const agora = Date.parse(TARDE);
    await juntarPlano('u', { plano: ITA, em: '2099-01-01T00:00:00.000Z' }, agora);
    expect((await juntarPlano('u', { plano: ENEM, em: new Date(agora + 1000).toISOString() }, agora + 1000)).plano).toEqual(ENEM);
  });
});

describe('the address', () => {
  it('is only for who signed in, and takes only a plan that exists', async () => {
    expect((await GET()).status).toBe(401);
    expect((await post({ plano: ITA })).status).toBe(401);
    await conta();
    for (const plano of [{ ...ITA, meta: 'usp' }, { ...ITA, semanas: '12' }, { ...ITA, desde: '2026-02-31' }, { ...ITA, mais: 1 }, 'ita', undefined]) expect((await post({ plano, em: TARDE })).status).toBe(422);
    expect((await post({ plano: ITA, em: 'ontem' })).status).toBe(422);
    expect((await post({ plano: ITA, em: TARDE })).status).toBe(200);
    expect(await (await GET()).json()).toEqual({ plano: ITA, em: TARDE });
  });
});

describe('from the browser to the account', () => {
  it('a plan made before signing in goes along, also one of the old shape', async () => {
    caixa.set('qm.plano.v1', JSON.stringify(ITA));
    expect(planoDaqui().plano).toEqual(ITA);
    const uid = await conta();
    expect(planoPorLevar(uid)).toBe(true);
    await acertarPlano(uid);
    expect((await planoDe(uid))?.plano).toEqual(ITA);
    expect(planoDaqui()).toEqual({ plano: ITA, outro: null });
    expect(planoPorLevar(uid)).toBe(false);
  });
  it('when both have one, the last stays and the page can give the other back', async () => {
    const uid = await conta();
    await juntarPlano(uid, { plano: ITA, em: CEDO });
    await guardarPlano(ENEM, null);
    await acertarPlano(uid);
    expect((await planoDe(uid))?.plano).toEqual(ENEM);
    expect(planoDaqui()).toEqual({ plano: ENEM, outro: ITA });
    await guardarPlano(ITA, uid);
    expect((await planoDe(uid))?.plano).toEqual(ITA);
    expect(planoDaqui()).toEqual({ plano: ITA, outro: null });
  });
  it('without a connection it waits here and goes later; two calls are one request', async () => {
    const uid = await conta();
    semRede = true;
    await guardarPlano(ITA, uid);
    expect(planoDaqui().plano).toEqual(ITA);
    expect(await planoDe(uid)).toBeNull();
    semRede = false;
    pedidos = 0;
    await Promise.all([acertarPlano(uid), acertarPlano(uid)]);
    expect(pedidos).toBe(1);
    expect((await planoDe(uid))?.plano).toEqual(ITA);
  });
  it('a change made here wins even if the clock of this device is behind', async () => {
    const uid = await conta();
    await juntarPlano(uid, { plano: ITA, em: new Date().toISOString() });
    await acertarPlano(uid);
    await new Promise(r => setTimeout(r, 5));
    const relogio = jest.spyOn(Date, 'now').mockReturnValue(Date.parse(CEDO));
    const volta = guardarPlano(null, uid);
    // Only the browser is late.
    relogio.mockRestore();
    await volta;
    expect(planoDaqui().plano).toBeNull();
    caixa.clear();
    await acertarPlano(uid);
    expect(planoDaqui().plano).toBeNull();
  });
  it('does not pass from one person to the next, and leaves the browser at sign-out', async () => {
    const ana = await conta();
    await guardarPlano(ITA, ana);
    const bia = await conta('bia@example.com');
    expect(planoPorLevar(bia)).toBe(false);
    await acertarPlano(bia);
    expect(await planoDe(bia)).toBeNull();
    expect(planoDaqui().plano).toBeNull();
    await guardarPlano(ENEM, bia);
    sairDoPlano();
    expect(caixa.size).toBe(0);
    await guardarPlano(ENEM, null);
    sairDoPlano();
    expect(planoDaqui().plano).toEqual(ENEM);
  });
});

it('comes in the copy of the data and goes with the account', async () => {
  const uid = await conta();
  await guardarPlano(ITA, uid);
  const u = (await getUser(uid))!;
  expect((await everythingOf(u)).plano).toEqual(ITA);
  await deleteAccount(u);
  expect(await planoDe(uid)).toBeNull();
});
