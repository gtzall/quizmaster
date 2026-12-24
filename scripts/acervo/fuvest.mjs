import { chave, gravar, HOJE, links, pagina, textoPdf } from './fonte.mjs';

const provas = [];
for (let ano = 2005; ano <= 2026; ano++) {
  const PAGINA = `https://www.fuvest.br/acervo-vestibular-${ano}`;
  try {
    const pdfs = links(await pagina(PAGINA), PAGINA).map(l => l.url).filter(u => /\.pdf$/i.test(u) && !/simulado|locais|resolu|notas|provao/i.test(u));
    const gabarito = pdfs.find(u => /gabarito.*retificado/i.test(u)) ?? pdfs.find(u => /fase\d?[-_]gabarito|gabarito_primeira_fase|gabarito\.oficial|1fase_prova_gab\.pdf|1fase_gab_1/i.test(u));
    const cadernos = pdfs.filter(u => /(fase1[-_]prova|primeira_fase_(prova|tipo)|1fase_prova)_?-?([VKQXZ]|V\d)\.pdf$|(prova_)?primeira_fase\.pdf$|_primeira_fase\.pdf$/i.test(u) && !/gabarito/i.test(u));
    if (!gabarito || !cadernos.length) throw new Error(`gabarito ${gabarito}, cadernos ${cadernos}`);
    const texto = (await textoPdf(gabarito, '-raw')).replace(/anulad[ao]/gi, '*').replace(/[‐‑–]/g, '-')
      // The corrected 2024 key strikes out the D by hand and leaves the E. Seen in the file itself.
      .replace(/\bD E(?=\s+\d)/g, ano === 2024 ? 'E' : '.replace(/[‐‑–]/g, '-');');
    const versoes = [];
    const [folha1] = texto.split('\f');

    if (/RESPOSTA\s+GRUPO/.test(folha1)) {
      // Old table: the answer first, then the number of that question in each version. Only V is linked.
      const linhas = [...texto.matchAll(/(?<!\S)([A-E*])((?:\s+\d{1,3}){5})(?!\S)/g)].map(m => [Number(m[2].trim().split(/\s+/)[0]), m[1]]);
      versoes.push({ nome: 'V', prova: cadernos[0], gabarito, chave: chave(linhas, 1, Math.max(...linhas.map(([n]) => n))) });
    } else {
      const nomes = [...folha1.matchAll(/prova\s+(V\d|[VKQXZ])(?=\s)/gi)].map(m => m[1]).filter((n, i, t) => t.indexOf(n) === i);
      const pares = [...folha1.matchAll(/(?<![\d/])(\d{1,2})\s*-?\s*([A-E*])(?=\s|$)/g)].map(m => [Number(m[1]), m[2]]);
      // Every line repeats the numbers once per version, always in the same order.
      const vezes = new Map();
      const de = nomes.map(() => []);
      for (const [n, l] of pares) {
        const i = vezes.get(n) ?? 0;
        vezes.set(n, i + 1);
        if (!de[i]) throw new Error(`questão ${n} aparece mais de ${nomes.length} vezes`);
        de[i].push([n, l]);
      }
      // The second page lists the same answers by question, with its number in each version. Both have to agree.
      const chaves = de.map(p => chave(p, 1, 90));
      let cruzadas = 0;
      for (const m of texto.slice(folha1.length).matchAll(new RegExp(`(?<!\\S)([A-E*])((?:\\s+\\d{1,2}\\*?){${nomes.length}})(?!\\S)`, 'g'))) {
        m[2].trim().split(/\s+/).forEach((n, i) => {
          if (chaves[i][parseInt(n) - 1] !== m[1]) throw new Error(`a tabela por questão discorda na ${n} da versão ${nomes[i]}`);
        });
        cruzadas++;
      }
      console.log(`${ano}: ${cruzadas} questões conferidas nas duas tabelas`);
      nomes.forEach((nome, i) => {
        const prova = cadernos.find(u => new RegExp(`[-_]${nome}\\.pdf$`, 'i').test(u)) ?? (cadernos.length === 1 && i === 0 ? cadernos[0] : null);
        if (prova) versoes.push({ nome, prova, gabarito, chave: chaves[i] });
      });
    }
    const capa = (await textoPdf(versoes[0].prova, '-raw', '-l', '3')).replace(/[\s¬]+/g, '');
    const horas = /(?:dura[^.]{0,30}?|[^a-z])(?:5(?:\(cinco\))?h|cincohoras)/i.test(capa) ? 5 : 0;
    provas.push({ id: `fuvest-${ano}-fase1`, banca: 'fuvest', ano, nome: '1ª fase', de: 1, letras: 5, blocos: [], minutos: horas ? horas * 60 : null, anulada: 'fora', pagina: PAGINA, versoes, conferidoEm: HOJE });
  } catch (e) {
    console.log(`fora: fuvest ${ano}: ${e.message}`);
  }
}
gravar('fuvest', provas);
