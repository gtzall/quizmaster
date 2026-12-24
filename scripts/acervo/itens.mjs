import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { FONTES } from './fonte.mjs';

/**
 * INEP's item table of one year, by booklet: CO_PROVA and area, the colour and the
 * 45 places in order. Foreign language gives two items to the first five places.
 * Null when the table of that year was not downloaded (see microdados.mjs).
 */
export function cadernos(ano) {
  const arquivo = path.join(FONTES, 'microdados', `itens-${ano}.csv`);
  if (!existsSync(arquivo)) return null;
  const [cab, ...linhas] = readFileSync(arquivo, 'latin1').trim().split(/\r?\n/).map(l => l.split(';'));
  const c = Object.fromEntries(cab.map((n, i) => [n.trim(), i]));
  const grupos = new Map();
  for (const l of linhas) {
    // The 2020 digital booklets come in two versions, one per foreign language, under the same code.
    const k = `${l[c.CO_PROVA]} ${l[c.SG_AREA]} ${l[c.TP_VERSAO_DIGITAL] ?? ''}`;
    const g = grupos.get(k) ?? grupos.set(k, { prova: l[c.CO_PROVA], area: l[c.SG_AREA], cor: l[c.TX_COR].trim().toUpperCase().replace(/^AMARELA$/, 'AMARELO').replace(/^BRANCA$/, 'BRANCO'), itens: [] }).get(k);
    g.itens.push({ pos: Number(l[c.CO_POSICAO]), lingua: l[c.TP_LINGUA] === '0' ? 'Inglês' : l[c.TP_LINGUA] === '1' ? 'Espanhol' : null, item: Number(l[c.CO_ITEM]), letra: l[c.TX_GABARITO].trim(), b: l[c.NU_PARAM_B]?.trim() ? Number(l[c.NU_PARAM_B]) : null });
  }
  return [...grupos.values()].map(g => {
    const inicio = Math.min(...g.itens.map(i => i.pos));
    // The 2017 table numbers the ten language items 1 to 10, so the rest of Linguagens sits five places ahead.
    if (Math.max(...g.itens.map(i => i.pos)) - inicio === 49) for (const i of g.itens) if (i.pos - inicio >= 5) i.pos -= 5;
    const lugares = Array.from({ length: 45 }, () => ({}));
    for (const i of g.itens) if (i.pos - inicio < 45) lugares[i.pos - inicio][i.lingua ?? ''] ??= i;
    return { prova: g.prova, area: g.area, cor: g.cor, lugares };
  });
}

/** Does this stretch of a key (45 places, letters or `*`, with the languages apart) say the same as the booklet? */
export function bate(caderno, letras, linguas = {}, lingua = 'Inglês') {
  let iguais = 0;
  let aberta = 0;
  for (let i = 0; i < 45; i++) {
    const l = letras[i];
    const pares = l === '.' ? Object.entries(linguas).map(([nome, k]) => [caderno.lugares[i][nome], k[aberta]]) : [[caderno.lugares[i][''] ?? caderno.lugares[i][lingua], l]];
    if (l === '.') aberta++;
    for (const [item, letra] of pares) {
      if (!item) return 0;
      // INEP marks an annulled item with X, and some keys print a letter for an item annulled later.
      if (letra === '*' || !/[A-E]/.test(item.letra)) continue;
      if (item.letra !== letra) return 0;
      iguais++;
    }
  }
  return iguais;
}
