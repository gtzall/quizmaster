import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Opens the first bytes of every booklet and key and says which ones are not a PDF any more, and which hosts
 * let another site show them in a frame. One request at a time; a host that refuses is left alone.
 */
const PASTA = path.join(import.meta.dirname, '../../lib/acervo/dados');
const so = process.argv.slice(2);
const provas = readdirSync(PASTA).filter(f => !so.length || so.includes(f.replace('.json', ''))).flatMap(f => JSON.parse(readFileSync(path.join(PASTA, f), 'utf8')));
const urls = [...new Set(provas.flatMap(p => p.versoes.flatMap(v => [v.prova, v.gabarito])))];
const fechados = new Set(), molduras = new Map();
let bons = 0;
for (const url of urls) {
  const { host } = new URL(url);
  if (fechados.has(host)) continue;
  await new Promise(r => setTimeout(r, 700));
  try {
    const res = await fetch(url, { headers: { Range: 'bytes=0-7', 'User-Agent': 'Mozilla/5.0 (compatible; acervo-de-provas/1.0)' }, signal: AbortSignal.timeout(30_000) });
    const leitor = res.body.getReader();
    const { value } = await leitor.read();
    await leitor.cancel();
    if ([401, 403, 429].includes(res.status)) fechados.add(host);
    const h = res.headers;
    molduras.set(host, [h.get('x-frame-options'), /frame-ancestors[^;]*/.exec(h.get('content-security-policy') ?? '')?.[0], h.get('content-disposition')?.split(';')[0], h.get('cross-origin-resource-policy')].map(x => x ?? '-').join(' '));
    if (res.ok && Buffer.from(value ?? []).toString('latin1').includes('%PDF')) bons++;
    else console.log(res.status, url);
  } catch (e) {
    console.log(e.cause?.code ?? e.message, url);
  }
}
console.log(`${bons} de ${urls.length} abrem`, fechados.size ? `recusaram: ${[...fechados]}` : '');
for (const [h, m] of molduras) console.log(h, '| x-frame-options, frame-ancestors, disposition, corp:', m);
