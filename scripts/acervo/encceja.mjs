import { chave, gravar, HOJE, links, pagina, textoPdf } from './fonte.mjs';

const RAIZ = 'https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/encceja/provas-e-gabaritos/';
/** The years whose national booklets INEP publishes as a PDF. The others have only the key, a zip or the reader's version. */
const ANOS = [2017, 2018, 2020, 2022];
const NIVEIS = [['fund', 'Ensino Fundamental', /fundamental|_EF_/i], ['medio', 'Ensino Médio', /medio|_EM_/i]];
/** Address of the files, name on the cover and name here. */
const PROVAS = {
  fund: [
    [/ciencias_naturais|_CN_|Fundamental_I_/i, /Ciências Naturais/i, 'Ciências Naturais'],
    [/historia|_HG_|Fundamental_II_/i, /História e Geogra/i, 'História e Geografia'],
    [/lingua_portuguesa|_LC_|Fundamental_III_/i, /Língua Portuguesa/i, 'Língua Portuguesa'],
    [/matematica|_MT_|Fundamental_IV_/i, /Matemática/i, 'Matemática'],
  ],
  medio: [
    [/natureza|_CNT_|Medio_I_/i, /Ciências da Natureza/i, 'Ciências da Natureza'],
    [/humanas|_CHT_|Medio_II_/i, /Ciências Humanas/i, 'Ciências Humanas'],
    [/linguagens|_LCT_|Medio_III_/i, /Linguagens/i, 'Linguagens'],
    [/matematica|_MTT_|Medio_IV_/i, /Matemática/i, 'Matemática'],
  ],
};
/** Keys INEP published as a picture, typed from the official file and checked against it by eye. Questions 31 to 60. */
const A_OLHO = {
  '2018 História e Geografia': 'DBCAAABDAB' + 'BDADDBBCAA' + 'AAABABCBDA',
  '2018 fund Matemática': 'BBDBADBACC' + 'AAADCDDCBB' + 'AADBBACBAD',
  '2018 Ciências Humanas': 'DCCDABBCBB' + 'BAABACADAD' + 'CADBDCDABB',
  '2018 medio Matemática': 'ACDACCBBAA' + 'CBBAADCDDC' + 'DDCDCDCACC',
};
const ascii = s => s.normalize('NFD').replace(/[^\w ]/g, '').toLowerCase().replace(/ /g, '-');

const provas = [];
for (const ano of ANOS) {
  const todos = links(await pagina(RAIZ + ano), RAIZ).filter(l => /^https?:.*\.pdf$/i.test(l.url) && /brasil\/20|_(PV|GB)_/.test(l.url) && !/ledor|ampl|super|exterior|ppl/i.test(l.url));
  for (const [id, nivel, reNivel] of NIVEIS) {
    for (const [reUrl, reCapa, nome] of PROVAS[id]) {
      try {
        const arquivo = u => u.split('/').at(-1);
        const meus = [...new Set(todos.map(l => l.url.replace(/^http:/, 'https:')))].filter(u => reNivel.test(u.replace(/^.*brasil/, '')) && reUrl.test(arquivo(u)));
        const prova = meus.filter(u => !/gabarito_|_GB_/i.test(arquivo(u)));
        const gabarito = meus.filter(u => /gabarito_|_GB_/i.test(arquivo(u)));
        if (prova.length !== 1 || gabarito.length !== 1) throw new Error(`${prova.length} cadernos e ${gabarito.length} gabaritos`);
        const texto = await textoPdf(gabarito[0], '-raw');
        const cru = await textoPdf(prova[0], '-raw');
        // One booklet of 2017 has a font whose letters come out 29 places back.
        const lido = cru.replace(/[\x03-\x61]/g, c => String.fromCharCode(c.charCodeAt(0) + 29)).replace(/y/g, 'ó');
        const caderno = (cru + lido).replace(/\s+/g, ' ');
        const capa = (cru.slice(0, 3000) + lido.slice(0, 3000)).replace(/\s+/g, ' ');
        const pronta = A_OLHO[`${ano} ${nome}`] ?? A_OLHO[`${ano} ${id} ${nome}`];
        // The two files must name the same level, subject and year before the key is trusted.
        for (const [onde, t] of [...(pronta ? [] : [['gabarito', texto.replace(/\s+/g, ' ')]]), ['caderno', capa]]) {
          if (!t.toLowerCase().includes(nivel.toLowerCase()) || !reCapa.test(t)) throw new Error(`o ${onde} não diz ${nivel}, ${nome}`);
        }
        if (!new RegExp(`ENCCEJA *${ano}`, 'i').test(caderno)) throw new Error(`o caderno não diz ${ano}`);
        const pares = [...texto.matchAll(/^\s*(\d{1,2})\s+([A-D]|Anulad[ao])\s*$/gim)].map(m => [Number(m[1]), m[2].length > 1 ? '*' : m[2]]);
        const de = pronta || pares.some(([n]) => n > 30) ? 31 : 1;
        provas.push({ id: `encceja-${ano}-${id}-${ascii(nome)}`, banca: 'encceja', ano, nome: `${nivel}, ${nome}`, de, letras: 4, blocos: [{ nome, de, ate: de + 29 }], minutos: null, anulada: 'fora', pagina: RAIZ + ano, versoes: [{ nome: 'Única', prova: prova[0], gabarito: gabarito[0], chave: pronta ?? chave(pares, de, de + 29) }], conferidoEm: HOJE });
      } catch (e) {
        console.log(`fora: encceja ${ano} ${id} ${nome}: ${e.message}`);
      }
    }
  }
}
gravar('encceja', provas);
