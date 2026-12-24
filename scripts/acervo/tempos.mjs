import { readFileSync } from 'node:fs';
import path from 'node:path';
import { gravar, textoPdf } from './fonte.mjs';

/**
 * Official time, read from the first three pages of the booklet itself, for every exam that
 * has none. Runs after the script of each board. A cover that is a picture, or
 * whose letters do not come out as text, was read by eye and is listed here.
 */
const HORAS = { duas: 2, tres: 3, quatro: 4, cinco: 5, 4: 4, 5: 5 };
const OLHO = {
  'ita-2026-fase1': 300,
  'ita-2020-fase1': 300,
  'fuvest-2021-fase1': 300,
  'fuvest-2018-fase1': 300,
  'fuvest-2017-fase1': 300,
  'fuvest-2015-fase1': 300,
  'ime-2026-linguas': 240,
  // Page 2: "O tempo total para a execução da prova é limitado a 4 (quatro) horas".
  'ime-2011-objetiva': 240,
  'unicamp-2021-dia1': 240,
  'unicamp-2021-dia2': 240,
  'unicamp-2019-fase1': 300,
  'encceja-2017-fund-ciencias-naturais': 240,
  'encceja-2017-fund-historia-e-geografia': 240,
  'encceja-2017-fund-lingua-portuguesa': 300,
  'encceja-2017-fund-matematica': 300,
  'encceja-2017-medio-ciencias-da-natureza': 240,
  'encceja-2017-medio-ciencias-humanas': 240,
  'encceja-2017-medio-linguagens': 300,
  'encceja-2017-medio-matematica': 300,
  // The English booklet says it: "Esta prova de Inglês e a de Português têm, conjuntamente, duração de quatro horas".
  'ita-2010-portugues': 240,
};
/** What else has to fit in the time printed on the cover. */
const DIVIDIDO = { 'ita-2010-ingles': 'a prova de Português', 'ita-2010-portugues': 'a prova de Inglês', 'ita-2017-quimica': 'dez questões escritas' };
/** ENCCEJA prints the time of the whole shift, and each shift has two exams. */
const TURNOS = {
  2017: [['ciencias-naturais', 'historia-e-geografia'], ['lingua-portuguesa', 'matematica'], ['ciencias-da-natureza', 'ciencias-humanas'], ['linguagens', 'matematica']],
  padrao: [['ciencias-naturais', 'matematica'], ['lingua-portuguesa', 'historia-e-geografia'], ['ciencias-da-natureza', 'matematica'], ['linguagens', 'ciencias-humanas']],
};
function divide(p, provas) {
  if (p.banca !== 'encceja') return DIVIDIDO[p.id];
  const [, base, materia] = p.id.match(/^(encceja-\d+-(?:fund|medio))-(.+)$/);
  const [a, b] = (base.endsWith('fund') ? [0, 1] : [2, 3]).map(i => (TURNOS[p.ano] ?? TURNOS.padrao)[i]).find(t => t.includes(materia));
  const outra = provas.find(o => o.id === `${base}-${a === materia ? b : a}`);
  return `${/linguagens|portuguesa/.test(outra.id) ? 'a redação e ' : ''}a prova de ${outra.nome.split(', ').slice(1).join(', ')}${/linguagens|portuguesa/.test(p.id) ? ' e a redação' : ''}`;
}
const DADOS = path.join(import.meta.dirname, '..', '..', 'lib', 'acervo', 'dados');

/** Minutes, or null when the cover says nothing. */
export function tempoDaCapa(texto) {
  const t = texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ');
  const m = t.match(/duracao (?:total )?(?:da prova|das provas, deste turno,)?:? ?(?:e )?(?:de )?(duas|tres|quatro|cinco|4|5) ?horas/);
  return m ? HORAS[m[1]] * 60 : null;
}

for (const banca of process.argv.slice(2)) {
  const provas = JSON.parse(readFileSync(path.join(DADOS, `${banca}.json`), 'utf8'));
  for (const p of provas) {
    if (p.minutos !== null && !divide(p, provas)) continue;
    const texto = await textoPdf(p.versoes[0].prova, '-l', '3').catch(() => '');
    p.minutos ??= tempoDaCapa(texto) ?? OLHO[p.id] ?? null;
    if (p.minutos !== null && divide(p, provas)) p.dividido = divide(p, provas);
    if (p.minutos === null) console.log(`sem tempo: ${p.id}`);
  }
  gravar(banca, provas);
}
