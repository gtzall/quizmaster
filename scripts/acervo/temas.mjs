import { readFileSync } from 'node:fs';
import path from 'node:path';
import { textoPdf } from './fonte.mjs';

/**
 * Reads the essay page of every booklet in lib/redacao/temas.json again and says where the theme is not on it.
 * 2009 is a picture (read by eye) and some fonts of 2021 write every letter 29 places away.
 */
const temas = JSON.parse(readFileSync(path.join(import.meta.dirname, '..', '..', 'lib', 'redacao', 'temas.json'), 'utf8'));
const so = t => t.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
const longe = t => [...t].map(c => (c.codePointAt(0) <= 97 && c > '\u0002' ? String.fromCodePoint(c.codePointAt(0) + 29) : c)).join('');
for (const t of temas) {
  const texto = await textoPdf(t.url, '-raw', '-f', String(t.pagina), '-l', String(t.pagina));
  const pedaco = so(t.tema).slice(0, 24);
  console.log(t.id, so(texto).includes(so(t.tema)) ? 'confere' : so(longe(texto)).includes(pedaco) ? 'confere, letras trocadas' : 'LER À MÃO', t.url);
}
