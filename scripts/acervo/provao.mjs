import { chave, gravar, HOJE, links, pagina, textoPdf } from './fonte.mjs';

const PAGINA = 'https://provaopaulistaseriado.vunesp.com.br/';
const ANO = { SEED2303: 2023, SEED2405: 2024, SEED2503: 2025, SEED2602: 2026 };

/**
 * Questions the 2025 appeals edict annulled while the key files still show a letter. Each number was
 * matched to the text of the question in the booklet. The four versions keep the same order of questions.
 */
const ANULADAS = { 'provao-2025-251': [5, 34], 'provao-2025-301': [42, 47] };
const NOTAS = {
  'provao-2025-251': 'As questões 5 e 34 foram anuladas no edital de recursos. O arquivo do gabarito ainda mostra letra nelas.',
  'provao-2025-301': 'As questões 42 e 47 tiveram recurso aceito no edital. Sobre a 42, o edital não diz se ela foi anulada ou se ganhou outra resposta, e aqui ela conta como anulada.',
};

const todos = links(await pagina(PAGINA), PAGINA).filter(l => /\.pdf$/i.test(l.url) && /_\d{3}_/.test(l.texto));
const grupos = new Map();
for (const l of todos) {
  const ano = ANO[/SEED\d{4}/.exec(l.url)?.[0]];
  const [, codigo] = /_(\d{3})_/.exec(l.texto);
  const versao = Number(/_(\d)\.pdf$/.exec(l.texto)?.[1]);
  const k = `${ano}-${codigo}`;
  const g = grupos.get(k) ?? grupos.set(k, { ano, codigo, prova: {}, gabarito: {} }).get(k);
  g[/Gabarito/.test(l.texto) ? 'gabarito' : 'prova'][versao] = l.url;
}

const provas = [];
for (const { ano, codigo, prova, gabarito } of grupos.values()) {
  const id = `provao-${ano}-${codigo}`;
  try {
    const [serie, tipo] = [Number(codigo[0]), codigo.slice(1)];
    const dia = tipo[0] === '0' || tipo[0] === '1' ? 1 : 2;
    const extra = tipo[1] === '1' && tipo !== '01' && tipo !== '51';
    const versoes = [];
    for (const v of [1, 2, 3, 4]) {
      if (!gabarito[v] || !prova[v]) throw new Error(`falta arquivo da versão ${v}`);
      const t = (await textoPdf(gabarito[v], '-raw')).replace(/anulad[ao]/gi, '*');
      const topo = t.replace(/\s+/g, ' ').slice(0, 260);
      if (!topo.includes(`${codigo}. PROVA`) || !topo.includes(`Versão ${v}`) || !topo.includes(`${serie}ª SÉRIE`)) throw new Error(`o gabarito ${v} é de outra prova: ${topo}`);
      const pares = [...t.matchAll(/(?<![\d.])(\d{1,2})\s+-\s+([A-E*])(?=\s|$)/g)].map(m => [Number(m[1]), m[2]]);
      versoes.push({ nome: String(v), prova: prova[v], gabarito: gabarito[v], chave: [...chave(pares, 1, pares.length)].map((l, i) => (ANULADAS[id]?.includes(i + 1) ? '*' : l)).join('') });
    }
    const n = versoes[0].chave.length;
    // Composition and time from the edicts of 2025 and 2026 (annexes II and IV). The 2024 booklets follow the same order, but no page gives their time.
    if (n !== (dia === 1 ? 48 : 42)) throw new Error(`${n} questões`);
    const blocos = dia === 1 ? [{ nome: 'Linguagens', de: 1, ate: 24 }, { nome: 'Ciências da Natureza', de: 25, ate: 48 }] : [{ nome: 'Matemática', de: 1, ate: 18 }, { nome: 'Ciências Humanas', de: 19, ate: 42 }];
    const redacao = serie === 3 && dia === 1;
    provas.push({ id, banca: 'provao', ano, nome: `${serie}ª série, ${dia}º dia`, ...(extra ? { aplicacao: 'Aplicação extra' } : {}), serie, de: 1, letras: 5, blocos, minutos: ano < 2025 ? null : redacao ? 300 : 240, ...(redacao ? { comRedacao: true } : {}), anulada: 'certa', ...(NOTAS[id] ? { nota: NOTAS[id] } : {}), pagina: PAGINA, versoes, conferidoEm: HOJE });
  } catch (e) {
    console.log(`fora: ${id}: ${e.message}`);
  }
}
gravar('provao', provas);
