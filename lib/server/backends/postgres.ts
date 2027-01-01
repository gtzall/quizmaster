import { randomBytes } from 'node:crypto';
import postgres from 'postgres';
import type { Backend, WriteOptions } from './types';

/**
 * One table on Postgres, made for servers that come and go: a few connections, let go when idle,
 * through the pooled address (so nothing that needs a session, such as prepared statements).
 */

let client: { address: string; sql: postgres.Sql } | null = null;

/** The certificate is always checked, whatever `sslmode` says: "require" alone would take anyone's. Only a database on this machine goes without. */
function connect(address: string): postgres.Sql {
  const url = URL.parse(address);
  // The address has the password in it, so it is never part of a message.
  if (!url?.hostname || !/^postgres(ql)?:$/.test(url.protocol)) throw new Error('DATABASE_URL is not a Postgres address');
  const here = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  url.search = '';
  return postgres(url.href, {
    ssl: here ? false : { rejectUnauthorized: true },
    max: 5,
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: false,
    fetch_types: false,
    onnotice: () => undefined,
  });
}

function open(): postgres.Sql {
  const address = process.env.DATABASE_URL?.trim() ?? '';
  if (client?.address !== address) client = { address, sql: connect(address) };
  return client.sql;
}

/** Lets go of the connections. For scripts and tests: a server never needs it. */
export async function close(): Promise<void> {
  const old = client;
  client = null;
  await old?.sql.end({ timeout: 5 });
}

const PATIENCE_MS = 10_000;
/** The connection went away: a server that was frozen, or a database that went to sleep. The ones with five characters come from Postgres. */
const LOST = new Set(['CONNECTION_CLOSED', 'CONNECTION_ENDED', 'CONNECTION_DESTROYED', 'CONNECT_TIMEOUT', 'NO_ANSWER', 'ECONNRESET', 'EPIPE', 'ETIMEDOUT', '57P01', '57P02', '57P03']);
const NO_TABLE = '42P01';

async function inTime<T>(answer: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<never>((_, no) => {
    timer = setTimeout(() => no(Object.assign(new Error('the database did not answer'), { code: 'NO_ANSWER' })), PATIENCE_MS);
  });
  return Promise.race([answer, late]).finally(() => clearTimeout(timer));
}

/**
 * Asks once more, on a new connection, when the first was lost. Every statement below can run
 * twice with the same result. The table is made the first time something says it is missing, so a
 * new database needs no extra step and a server that starts costs no extra question.
 */
async function ask<T>(question: (sql: postgres.Sql) => Promise<T>): Promise<T> {
  let again = true;
  let made = false;
  for (;;) {
    const sql = open();
    try {
      return await inTime(question(sql));
    } catch (e) {
      const code = (e as { code?: string }).code ?? '';
      if (code === NO_TABLE && !made) {
        made = true;
        await inTime(makeTable(sql));
      } else if (LOST.has(code) && again) {
        again = false;
        if (client?.sql === sql) client = null;
        void sql.end({ timeout: 0 }).catch(() => undefined);
      } else throw e;
    }
  }
}

/** Servers that start together wait for each other here: "if not exists" alone can fail when two run at once. */
async function makeTable(sql: postgres.Sql): Promise<void> {
  await sql.begin(async t => {
    await t`select pg_advisory_xact_lock(20261)`;
    // "C" sorts by byte, which is what lets the key itself answer for a prefix.
    await t`create table if not exists registros (
      chave text collate "C" primary key,
      valor text not null,
      versao text not null,
      vence timestamptz,
      gravado timestamptz not null default now()
    )`;
    await t`create index if not exists registros_vence on registros (vence) where vence is not null`;
  });
}

export const read: Backend['read'] = key =>
  ask(async sql => {
    const [r] = await sql<{ valor: string; versao: string }[]>`select valor, versao from registros where chave = ${key} and (vence is null or vence > now())`;
    return r ? { sealed: r.valor, tag: r.versao } : null;
  });

const newTag = () => randomBytes(12).toString('hex');

/**
 * The version is drawn here and not counted by the database: a record deleted and made again never
 * looks like the one before, and a write whose answer got lost finds itself when it is repeated.
 */
export async function write(key: string, sealed: string, opts: WriteOptions & { expires?: Date | null; tag?: string } = {}): Promise<boolean> {
  const tag = opts.tag ?? newTag();
  const expires = opts.expires ?? (opts.ttlDays ? new Date(Date.now() + opts.ttlDays * 86_400_000) : null);
  const done = await ask(sql =>
    opts.ifMatch
      ? sql`update registros set valor = ${sealed}, versao = ${tag}, vence = ${expires}, gravado = now()
          where chave = ${key} and ((versao = ${opts.ifMatch} and (vence is null or vence > now())) or versao = ${tag}) returning 1`
      : sql`insert into registros (chave, valor, versao, vence) values (${key}, ${sealed}, ${tag}, ${expires})
          on conflict (chave) do update set valor = excluded.valor, versao = excluded.versao, vence = excluded.vence, gravado = now()
          where ${!opts.createOnly} or registros.vence <= now() or registros.versao = excluded.versao returning 1`
  );
  if (opts.ttlDays) await sweep();
  return done.length > 0;
}

/** Records past their day already count as gone. This takes them out for real, at most once an hour. */
let swept = 0;
async function sweep(): Promise<void> {
  if (Date.now() - swept < 3600_000) return;
  swept = Date.now();
  // The write that led here is done, so a failure to clean up is not its problem.
  await ask(sql => sql`delete from registros where vence <= now()`).catch(() => undefined);
}

// "~" comes after every character a key can have.
const under = (sql: postgres.Sql, prefix: string) => sql`chave >= ${prefix} and chave < ${`${prefix}~`} and (vence is null or vence > now())`;

export const list: Backend['list'] = prefix => ask(async sql => (await sql<{ chave: string }[]>`select chave from registros where ${under(sql, prefix)} order by chave`).map(r => r.chave));

/** Key and version of every record, for the script that copies them from Blob. */
export const tags = () => ask(async sql => new Map((await sql<{ chave: string; versao: string }[]>`select chave, versao from registros where ${under(sql, '')}`).map(r => [r.chave, r.versao])));

export async function del(key: string, ifMatch?: string): Promise<void> {
  await ask(sql => sql`delete from registros where chave = ${key} and ${ifMatch ? sql`versao = ${ifMatch}` : sql`true`}`);
}
