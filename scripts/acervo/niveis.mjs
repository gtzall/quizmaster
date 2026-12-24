import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { FONTES } from './fonte.mjs';
import { cadernos } from './itens.mjs';

/**
 * Ties each ENEM question of api.enem.dev to INEP's difficulty parameter (NU_PARAM_B).
 * The API gives no booklet colour, so the booklet is found by its answers: the 45 letters of an area
 * are compared with every booklet of the year. An area enters only when one key fits at least 40 letters
 * and no other key comes near. Reads FONTES/enem.dev/<year>.json: [{ index, language, correctAlternative }].
 */
const ORDEM = ano => (ano >= 2017 ? ['LC', 'CH', 'CN', 'MT'] : ano === 2009 ? ['CN', 'CH', 'LC', 'MT'] : ['CH', 'CN', 'LC', 'MT']);

export function achar(tabela, area, questoes, inicio) {
  const notas = tabela.filter(c => c.area === area).map(c => {
    let iguais = 0, total = 0;
    const diferentes = [];
    c.lugares.forEach((l, i) => {
      const letra = questoes.get(inicio + i);
      if (!l[''] || !letra || !/[A-E]/.test(l[''].letra)) return;
      total++;
      if (l[''].letra === letra) iguais++;
      else diferentes.push([inicio + i, l[''].letra]);
    });
    return { c, iguais, total, diferentes };
  }).sort((a, b) => b.iguais - a.iguais);
  const [melhor] = notas;
  // Booklets with nearly the same items in the same places are reprints of one colour (large print, reader, Libras).
  const rival = notas.find(n => n.c.lugares.filter((l, i) => l['']?.item !== melhor.c.lugares[i]['']?.item).length > 5);
  const serve = melhor.iguais >= 36 && melhor.total - melhor.iguais <= 5 && (!rival || rival.iguais <= melhor.iguais - 5);
  return serve ? { ...melhor, rival: rival?.iguais ?? 0 } : null;
}

if (process.argv[1]?.endsWith('niveis.mjs')) {
  const b = {}, correcoes = {}, prova = {};
  for (let ano = 2009; ano <= 2023; ano++) {
    const questoes = new Map(JSON.parse(readFileSync(path.join(FONTES, 'enem.dev', `${ano}.json`), 'utf8')).filter(q => !q.language).map(q => [q.index, q.correctAlternative]));
    const tabela = cadernos(ano);
    b[ano] = [];
    ORDEM(ano).forEach((area, k) => {
      const m = achar(tabela, area, questoes, k * 45 + 1);
      if (!m) return console.log(`sem prova: ${ano} ${area}`), b[ano].push(...Array(45).fill(null));
      b[ano].push(...m.c.lugares.map(l => (l['']?.b == null ? null : Math.round(l[''].b * 100) / 100)));
      for (const [n, letra] of m.diferentes) correcoes[`enem-${ano}-${n}`] = letra;
      prova[`${ano} ${area}`] = [Number(m.c.prova), m.c.cor, m.iguais, m.total, m.rival];
    });
  }
  const saida = path.join(import.meta.dirname, '../../lib/questions/enem-inep.json');
  writeFileSync(saida, `{\n"prova": ${JSON.stringify(prova)},\n"correcoes": ${JSON.stringify(correcoes)},\n"b": {\n${Object.entries(b).map(([a, v]) => `"${a}": ${JSON.stringify(v)}`).join(',\n')}\n}\n}\n`);
  const todos = Object.values(b).flat().filter(x => x !== null).sort((x, y) => x - y);
  console.log(todos.length, [0.1, 0.25, 0.5, 0.75, 0.9].map(q => todos[Math.floor(q * todos.length)]), 'faixas', [0.5, 1.25, 2, 99].map((t, i, a) => todos.filter(x => x < t && x >= (a[i - 1] ?? -99)).length));
  console.log(Object.keys(correcoes).length, JSON.stringify(correcoes)); console.log(JSON.stringify(prova));
}
