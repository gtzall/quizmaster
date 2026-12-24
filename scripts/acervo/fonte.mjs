import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

/**
 * Reads official pages and files for the exam collection. One request at a time
 * with a pause between them, a plain client, and a host that refuses once
 * (401, 403, 429) is not asked again. Files stay in a folder outside the
 * repository and are only ever read as text.
 */

export const FONTES = process.env.ACERVO_FONTES ?? path.join(tmpdir(), 'acervo-fontes');
const DADOS = path.join(import.meta.dirname, '..', '..', 'lib', 'acervo', 'dados');
const PAUSA_MS = 1200;
const AGENTE = 'Mozilla/5.0 (compatible; acervo-de-provas/1.0)';

const recusou = new Set();
let ultima = 0;

const arquivoDe = url => path.join(FONTES, new URL(url).hostname, `${createHash('sha1').update(url).digest('hex').slice(0, 10)}-${path.basename(new URL(url).pathname).replace(/[^\w.-]/g, '_').slice(-60) || 'pagina'}`);

/** Downloads once and keeps the file. Returns its path, or throws saying why not. */
export async function baixar(url) {
  const arquivo = arquivoDe(url);
  if (existsSync(arquivo)) return arquivo;
  const host = new URL(url).hostname;
  if (recusou.has(host)) throw new Error(`${host} já recusou um pedido`);
  await new Promise(r => setTimeout(r, Math.max(0, ultima + PAUSA_MS - Date.now())));
  let res, corpo;
  // A dropped connection (INEP's server does that) gets two more tries after a rest. A refusal gets none.
  for (let vez = 1; !corpo; vez++) {
    try {
      res = await fetch(url, { headers: { 'User-Agent': AGENTE }, signal: AbortSignal.timeout(90_000) });
      corpo = Buffer.from(await res.arrayBuffer());
    } catch (e) {
      if (vez === 3) throw new Error(`${e.cause?.code ?? e.message} em ${url}`);
      await new Promise(r => setTimeout(r, 8000));
    } finally {
      ultima = Date.now();
    }
  }
  if ([401, 403, 429].includes(res.status)) recusou.add(host);
  if (!res.ok) throw new Error(`${res.status} em ${url}`);
  mkdirSync(path.dirname(arquivo), { recursive: true });
  writeFileSync(arquivo, corpo);
  return arquivo;
}

export const pagina = async url => readFileSync(await baixar(url), 'utf8');

/** Text of a PDF with its columns kept in place, or in the order it was written with `-raw`. */
export async function textoPdf(url, ...opcoes) {
  const arquivo = await baixar(url);
  if (readFileSync(arquivo).subarray(0, 5).toString() !== '%PDF-') throw new Error(`não é PDF: ${url}`);
  return execFileSync('pdftotext', [...(opcoes.includes('-raw') ? [] : ['-layout']), '-enc', 'UTF-8', ...opcoes, arquivo, '-'], { encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] });
}

const semTags = h =>
  h
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&([a-z])(acute|grave|circ|tilde|cedil);/gi, '$1')
    .replace(/\s+/g, ' ')
    .trim();

/** Every link of a page, absolute, with its text. */
export function links(html, base) {
  const out = [];
  for (const m of html.matchAll(/<a\b[^>]*?href\s*=\s*(?:"([^"]+)"|'([^']+)')[^>]*>([\s\S]*?)<\/a>/gi)) {
    try {
      out.push({ url: new URL((m[1] ?? m[2]).replace(/&amp;/g, '&').trim(), base).href, texto: semTags(m[3]), em: m.index });
    } catch {
      // Not an address.
    }
  }
  return out;
}

/** "12 B" pairs to one string, in order from `de` to `ate`. Throws when a number is missing or says two things. */
export function chave(pares, de, ate) {
  const visto = new Map();
  for (const [n, letra] of pares) {
    if (n < de || n > ate) continue;
    if (visto.has(n) && visto.get(n) !== letra) throw new Error(`questão ${n} aparece com ${visto.get(n)} e ${letra}`);
    visto.set(n, letra);
  }
  let s = '';
  for (let n = de; n <= ate; n++) {
    if (!visto.has(n)) throw new Error(`falta a questão ${n}`);
    s += visto.get(n);
  }
  return s;
}

export const HOJE = new Date().toISOString().slice(0, 10);

export function gravar(banca, provas) {
  mkdirSync(DADOS, { recursive: true });
  provas.sort((a, b) => b.ano - a.ano || a.id.localeCompare(b.id));
  writeFileSync(path.join(DADOS, `${banca}.json`), `${JSON.stringify(provas, null, 1)}\n`);
  console.log(`${banca}: ${provas.length} provas`);
}
