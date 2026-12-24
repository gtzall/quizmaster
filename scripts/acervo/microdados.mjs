import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { FONTES } from './fonte.mjs';

/**
 * Takes only ITENS_PROVA out of INEP's microdata ZIPs (hundreds of MB each) by
 * asking for byte ranges: the end of the file, the index, then that one entry.
 * Usage: node scripts/acervo/microdados.mjs 2009 2025
 */

const [de, ate = de] = process.argv.slice(2).map(Number);
const pasta = path.join(FONTES, 'microdados');
mkdirSync(pasta, { recursive: true });
const espera = ms => new Promise(r => setTimeout(r, ms));

async function trecho(url, range) {
  await espera(1200);
  const res = await fetch(url, { headers: { Range: `bytes=${range}`, 'User-Agent': 'Mozilla/5.0 (compatible; acervo-de-provas/1.0)' }, signal: AbortSignal.timeout(120_000) });
  // A plain 200 would be the whole ZIP.
  if (res.status !== 206) {
    await res.body?.cancel();
    throw new Error(`${res.status} em vez de 206`);
  }
  return { corpo: Buffer.from(await res.arrayBuffer()), total: Number(res.headers.get('content-range').split('/')[1]) };
}

async function indice(url) {
  const { corpo, total } = await trecho(url, '-66000');
  const fim = corpo.lastIndexOf(Buffer.from('504b0506', 'hex'));
  if (fim < 0) throw new Error('fim do ZIP não encontrado');
  let tamanho = corpo.readUInt32LE(fim + 12);
  let inicio = corpo.readUInt32LE(fim + 16);
  const z64 = corpo.lastIndexOf(Buffer.from('504b0606', 'hex'));
  if (inicio === 0xffffffff && z64 >= 0) {
    tamanho = Number(corpo.readBigUInt64LE(z64 + 40));
    inicio = Number(corpo.readBigUInt64LE(z64 + 48));
  }
  const base = total - corpo.length;
  const dir = inicio >= base ? corpo.subarray(inicio - base, inicio - base + tamanho) : (await trecho(url, `${inicio}-${inicio + tamanho - 1}`)).corpo;
  const itens = [];
  for (let p = 0; p + 46 <= dir.length && dir.readUInt32LE(p) === 0x02014b50; ) {
    const [n, x, c] = [dir.readUInt16LE(p + 28), dir.readUInt16LE(p + 30), dir.readUInt16LE(p + 32)];
    const e = { nome: dir.toString('latin1', p + 46, p + 46 + n), metodo: dir.readUInt16LE(p + 10), comp: dir.readUInt32LE(p + 20), cheio: dir.readUInt32LE(p + 24), em: dir.readUInt32LE(p + 42) };
    const extra = dir.subarray(p + 46 + n, p + 46 + n + x);
    for (let q = 0; q + 4 <= extra.length; q += 4 + extra.readUInt16LE(q + 2)) {
      if (extra.readUInt16LE(q) !== 1) continue;
      let r = q + 4;
      for (const k of ['cheio', 'comp', 'em']) if (e[k] === 0xffffffff) { e[k] = Number(extra.readBigUInt64LE(r)); r += 8; }
    }
    itens.push(e);
    p += 46 + n + x + c;
  }
  return itens;
}

for (let ano = de; ano <= ate; ano++) {
  const destino = path.join(pasta, `itens-${ano}.csv`);
  if (existsSync(destino)) continue;
  const url = `https://download.inep.gov.br/microdados/microdados_enem_${ano}.zip`;
  try {
    const todos = await indice(url);
    const achados = todos.filter(e => /itens.*prova.*\.csv$/i.test(e.nome));
    if (!achados.length) {
      console.log(ano, 'sem ITENS_PROVA:', todos.map(e => e.nome).filter(n => /iten|\.csv|\.txt/i.test(n)).slice(0, 12).join(' | '));
      continue;
    }
    const [e] = achados;
    const { corpo } = await trecho(url, `${e.em}-${e.em + 30 + 1024 + e.comp}`);
    const dados = 30 + corpo.readUInt16LE(26) + corpo.readUInt16LE(28);
    const bruto = corpo.subarray(dados, dados + e.comp);
    const csv = e.metodo === 8 ? inflateRawSync(bruto) : bruto;
    if (csv.length !== e.cheio) throw new Error('tamanho não confere');
    writeFileSync(destino, csv);
    console.log(ano, e.nome, csv.length, csv.toString('latin1').split(/\r?\n/, 2).join(' / '));
  } catch (erro) {
    console.log(ano, 'ERRO', erro.message);
  }
}
