// Copies every record from the Vercel Blob store to Postgres. It never writes to Blob, never
// deletes from it, and never prints what a record says: only folders and numbers.
//
//   node scripts/migrar-banco.mjs               looks and compares; at most it makes the empty table
//   node scripts/migrar-banco.mjs --gravar      copies, then opens every copy and compares it
//
// It can run as many times as needed until the site moves: what changed in Blob meanwhile is
// copied again, and what was deleted there leaves the copy. Once the site has written to Postgres
// it stops, because copying again would bring back what people deleted since.
//   --completar    goes on anyway: brings only what Postgres does not have, changes nothing there
//   --pular        leaves out records that do not open, instead of stopping at them
//
// Needs Node 22.18 or newer, and the site's variables: BLOB_READ_WRITE_TOKEN, DATABASE_URL,
// QM_SECRET, and QM_OLD_SECRET if the site has one. README.md says how to run it on Vercel.
import { createHash } from 'node:crypto';

const [GRAVAR, COMPLETAR, PULAR] = ['--gravar', '--completar', '--pular'].map(f => process.argv.includes(f));
const estranho = process.argv.slice(2).find(a => !['--gravar', '--completar', '--pular'].includes(a));
const sair = texto => {
  console.error(`\n${texto}`);
  process.exit(1);
};
if (estranho) sair(`Opção desconhecida: ${estranho}`);
if (!process.features.typescript) sair('Este script precisa do Node 22.18 ou mais novo.');
for (const nome of ['BLOB_READ_WRITE_TOKEN', 'DATABASE_URL', 'QM_SECRET']) if (!process.env[nome]?.trim()) sair(`Falta a variável ${nome}.`);

const blob = await import('../lib/server/backends/blob.ts');
const pg = await import('../lib/server/backends/postgres.ts');
const { decrypt, encrypt } = await import('../lib/server/crypto.ts');

/** Days that records of these folders last, counted from when they were written. The same as in the code that writes them. */
const PRAZO = { desafios: 60, 'desafio-respostas': 60, 'desafios-prova': 60, tentativas: 1 };
/** Versions written here begin with this, and then say which version of Blob they are. The site's own never do. */
const MARCA = 'blob:';

const pasta = key => (key.includes('/') ? key.slice(0, key.indexOf('/')) : key);
const digital = texto => createHash('sha256').update(texto).digest('hex');
/** At most `n` at a time. */
async function cada(lista, n, f) {
  const fila = lista[Symbol.iterator]();
  await Promise.all(Array.from({ length: n }, async () => { for (const x of fila) await f(x); }));
}
const contas = {};
const contar = (key, o) => {
  const c = (contas[pasta(key)] ??= { 'no Blob': 0, novos: 0, mudados: 0, 'já lá': 0, conferidos: 0 });
  if (o) c[o]++;
};

/** Opens the record as the site would. Null when it does not open. */
function abrir(selado) {
  try {
    const texto = decrypt(selado);
    JSON.parse(texto);
    return texto;
  } catch {
    return null;
  }
}

async function migrar() {
  const agora = Date.now();
  // Opens the secrets before anything else, so a wrong one is not taken for bad records.
  encrypt('');
  const [origem, destino] = [await blob.listAll(), await pg.tags()];
  const doSite = [...destino.values()].filter(v => !v.startsWith(MARCA)).length;
  if (doSite && !COMPLETAR)
    throw new Error(`O site já gravou ${doSite} registros neste Postgres. Copiar de novo traria de volta o que foi apagado depois da mudança.\nPara trazer do Blob só o que falta aqui, sem mexer no que já existe, use --completar.`);

  const lidos = new Map();
  const fechados = {};
  let vencidos = 0;
  await cada(origem, 8, async ({ key, written }) => {
    const dias = PRAZO[pasta(key)];
    const expires = dias ? new Date(written.getTime() + dias * 86_400_000) : null;
    if (expires && expires.getTime() <= agora) return void vencidos++;
    const r = await blob.read(key);
    // Deleted since the list was made.
    if (!r) return;
    contar(key, 'no Blob');
    const texto = abrir(r.sealed);
    if (texto === null) return void (fechados[pasta(key)] = (fechados[pasta(key)] ?? 0) + 1);
    const tag = MARCA + r.tag;
    const la = destino.get(key);
    const mantido = la !== undefined && !la.startsWith(MARCA);
    contar(key, la === undefined ? 'novos' : la === tag || COMPLETAR ? 'já lá' : 'mudados');
    lidos.set(key, { tag, expires, la, mantido, digital: digital(texto), selado: r.sealed });
  });
  const ruins = Object.entries(fechados);
  if (ruins.length) {
    console.log(`Não abriram com estas chaves: ${ruins.map(([p, n]) => `${n} em ${p}`).join(', ')}.`);
    if (!PULAR) throw new Error('Nada foi gravado. Se o token do Blob já foi trocado, ponha o antigo em QM_OLD_SECRET. Se o site também não abre esses registros, use --pular para deixá-los de fora.');
  }
  const sobras = doSite ? [] : [...destino].filter(([key]) => !origem.some(o => o.key === key));

  let falhas = 0;
  if (GRAVAR) {
    await cada([...lidos], 4, async ([key, r]) => {
      if (r.la === r.tag || (COMPLETAR && r.la !== undefined)) return;
      // Sealed again with QM_SECRET, so the copy does not need the token of the store to be read.
      const selado = encrypt(decrypt(r.selado));
      const foi = await pg.write(key, selado, { ...(r.la === undefined ? { createOnly: true } : { ifMatch: r.la }), expires: r.expires, tag: r.tag });
      // The site wrote it between the list and now. What is there is newer.
      if (!foi) r.mantido = true;
    });
    // Deleted in Blob after an earlier copy.
    for (const [key, versao] of sobras) await pg.del(key, versao);

    const chegaram = await pg.tags();
    await cada([...lidos], 4, async ([key, r]) => {
      if (r.expires && r.expires.getTime() <= Date.now()) return;
      const copia = await pg.read(key);
      const texto = copia && abrir(copia.sealed);
      const nosso = copia?.tag === r.tag;
      if (texto !== null && chegaram.has(key) && (r.mantido || COMPLETAR || (nosso && digital(texto) === r.digital))) contar(key, 'conferidos');
      else falhas++;
    });
    for (const [key] of sobras) if (await pg.read(key)) falhas++;
  }

  console.table(contas);
  const soma = o => Object.values(contas).reduce((n, c) => n + c[o], 0);
  if (vencidos) console.log(`${vencidos} já tinham vencido e ficaram de fora.`);
  if (sobras.length) console.log(`${sobras.length} foram apagados no Blob depois da última cópia e ${GRAVAR ? 'saíram' : 'sairão'} do Postgres.`);
  if (!GRAVAR) return console.log(`Nada foi gravado. Com --gravar: ${soma('novos')} novos e ${soma('mudados')} mudados.`);
  if (falhas) throw new Error(`${falhas} registros não conferem. O Blob está como antes: não mude o site para o Postgres, e rode de novo.`);
  console.log(`Tudo certo: ${soma('conferidos')} de ${lidos.size} registros abertos no Postgres e iguais aos do Blob. O Blob está como antes.`);
}

try {
  await migrar();
} catch (e) {
  // The message only: the rest of an error can carry what was being written.
  process.exitCode = 1;
  console.error(`\n${e instanceof Error ? e.message : 'Erro desconhecido.'}`);
} finally {
  await pg.close();
}
