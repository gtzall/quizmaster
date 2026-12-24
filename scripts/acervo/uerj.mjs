import { chave, gravar, HOJE, links, pagina, textoPdf } from './fonte.mjs';

const SITE = 'https://www.vestibular.uerj.br/';
/** Page of each exam, by year of entry and exam. */
const PAGINAS = {
  '2027-1': '?page_id=16862', '2027-2': '?page_id=17124', '2026-1': '?p=15701', '2026-2': '?page_id=15994', '2025-1': '?page_id=14486', '2025-2': '?page_id=14817',
  '2024-1': '?page_id=13475', '2024-2': '?page_id=13774', '2023-0': '?page_id=12911', '2022-0': '?page_id=12028', '2021-0': '?page_id=11072', '2020-1': '?page_id=7641', '2020-2': '?page_id=8539', '2019-1': '?page_id=6445', '2019-2': '?page_id=6700',
};
const ANTERIORES = `${SITE}?page_id=7069`;
const LINGUAS = [['Espanhol', /ESPANHOL/], ['Francês', /FRANC[ÊE]S/], ['Inglês', /INGL[ÊE]S/]];
/** Keys whose layout no reader follows, typed from the official file and checked against it by eye. */
const A_OLHO = {
  '2026-1': { base: 'ACBCDADB' + 'BDBCDCADAACDBA' + '.....' + 'ADCCBBA' + 'BCA*ACCBDDDA' + 'ACDADBCBDBCCAB', linguas: ['DDCAB', 'CCDBA', 'DCADB'] },
  '2027-2': { base: 'DCACBABD' + 'ACADBABDDBBCCD' + '.....' + 'ABCDAB*' + 'BCCCBADDABDA' + 'AABACDBACDCCDB', linguas: ['BCDAD', 'ADCBB', 'CDBCA'] },
  '2023-0': { base: 'ABDC' + 'DADACCB' + '.......' + 'ACBADBD' + 'BCDCAAD' + 'D*DCBCA' + 'DADABCC' + 'BADBCCA' + 'ADCDBAC', linguas: ['AADDACC', 'ABCDADB', 'CCAABDB'] },
};

/** First question of each subject, read from the page headings of the booklets. The 2012 pages have no readable numbers. */
const FAIXAS = ano => [
  [2024, { 'Texto base': 1, Linguagens: 9, Matemática: 28, 'Ciências da Natureza': 35, 'Ciências Humanas': 47 }],
  [2021, { 'Texto base': 1, Linguagens: 5, 'Língua estrangeira': 12, Matemática: 19, Biologia: 26, Física: 33, Química: 40, Geografia: 47, História: 54 }],
  [2020, { 'Texto base': 1, Linguagens: 10, Matemática: 28, 'Ciências da Natureza': 35, 'Ciências Humanas': 47 }],
  [2014, { Linguagens: 1, Matemática: 22, 'Ciências da Natureza': 30, 'Ciências Humanas': 45 }],
  [2013, { Linguagens: 1, 'Natureza e Matemática': 22, 'Ciências Humanas': 44 }],
  [0, {}],
].find(([de]) => ano >= de)[1];
const FAIXAS_DA_PROVA = {
  '2019-1': { 'Texto base': 1, Linguagens: 12, Matemática: 29, 'Ciências da Natureza': 35, 'Ciências Humanas': 47 },
  '2019-2': { 'Texto base': 1, Linguagens: 11, Matemática: 29, 'Ciências da Natureza': 35, 'Ciências Humanas': 47 },
  '2018-1': { 'Texto base': 1, Linguagens: 13, Matemática: 31, 'Ciências da Natureza': 37, 'Ciências Humanas': 48 },
  '2018-2': { 'Texto base': 1, Linguagens: 13, Matemática: 30, 'Ciências da Natureza': 36, 'Ciências Humanas': 48 },
};

function ler(texto) {
  const linhas = texto.replace(/anulada/gi, '*').split('\n');
  const pares = [];
  const porLingua = LINGUAS.map(() => []);
  let lingua = -1;
  // Older keys: "26 B" pairs, with each language under its heading.
  const cabecalho = linhas.find(l => LINGUAS.every(([, re]) => re.test(l)));
  for (const l of linhas) {
    if (!cabecalho) lingua = LINGUAS.findIndex(([, re]) => re.test(l)) >= 0 ? LINGUAS.findIndex(([, re]) => re.test(l)) : lingua;
    const vistos = new Map();
    for (const m of l.matchAll(/(?<!\d)(\d{1,2})\s*([A-D*])(?=\s|$)/g)) {
      const n = Number(m[1]);
      pares.push([n, m[2]]);
      const col = cabecalho ? (vistos.get(n) ?? 0) : lingua;
      vistos.set(n, col + 1);
      if (col >= 0) porLingua[col].push([n, m[2]]);
    }
  }
  if (pares.length > 60) {
    const vezes = new Map();
    for (const [n] of pares) vezes.set(n, (vezes.get(n) ?? 0) + 1);
    const de = [...vezes].filter(([, v]) => v === 3).map(([n]) => n).sort((a, b) => a - b);
    if (!de.length || de.at(-1) - de[0] + 1 !== de.length) throw new Error(`línguas em ${de}`);
    const base = chave([...pares.filter(([n]) => vezes.get(n) === 1), ...de.map(n => [n, '.'])], 1, 60);
    return { base, linguas: porLingua.map(p => chave(p, de[0], de.at(-1))) };
  }
  // Newer keys: a row of numbers and a row of letters, always in the order of the booklet.
  const corpo = linhas.slice(linhas.findIndex(l => /TEXTO BASE/.test(l)) + 1);
  const letras = corpo.filter(l => /^[\sA-D*]+$/.test(l)).join('').replace(/\s/g, '');
  if (letras.length !== 70) throw new Error(`${letras.length} letras em vez de 70`);
  return { base: `${letras.slice(0, 22)}.....${letras.slice(37)}`, linguas: [0, 1, 2].map(i => letras.slice(22 + i * 5, 27 + i * 5)) };
}

const lista = [];
for (const [quando, onde] of Object.entries(PAGINAS)) {
  const pdfs = links(await pagina(SITE + onde), SITE).filter(l => /\.pdf$/i.test(l.url) && !/LEI-N/.test(l.url));
  lista.push({ quando, pagina: SITE + onde, prova: pdfs.find(l => /^(Prova|Questões Objetivas)$/.test(l.texto))?.url, gabarito: pdfs.find(l => /^Gabarito/.test(l.texto))?.url });
}
const velhos = links(await pagina(ANTERIORES), SITE).filter(l => /\d{4}_\deq_/.test(l.url));
for (const p of velhos.filter(l => l.texto === 'Prova')) {
  const [, ano, ex] = /(\d{4})_(\d)eq/.exec(p.url);
  lista.push({ quando: `${ano}-${ex}`, pagina: ANTERIORES, prova: p.url, gabarito: velhos.find(l => l.texto === 'Gabarito' && l.url.includes(`/${ano}_${ex}eq`))?.url });
}

const provas = [];
for (const { quando, pagina: pag, prova, gabarito } of lista) {
  const [ano, ex] = quando.split('-').map(Number);
  try {
    const { base, linguas } = A_OLHO[quando] ?? ler(await textoPdf(gabarito));
    const capa = (await textoPdf(prova, '-l', '1')).replace(/\s+/g, ' ');
    const horas = { quatro: 240, cinco: 300 }[/prova(?:s)? é de (quatro|cinco) horas/.exec(capa)?.[1]] ?? null;
    const inicios = Object.entries(FAIXAS_DA_PROVA[quando] ?? FAIXAS(ano));
    const blocos = inicios.map(([nome, de], i) => ({ nome, de, ate: (inicios[i + 1]?.[1] ?? 61) - 1 }));
    provas.push({ id: `uerj-${ano}-${ex ? `eq${ex}` : 'unico'}`, banca: 'uerj', ano, nome: ex ? `${ex}º exame de qualificação` : 'Exame único', de: 1, letras: 4, blocos, minutos: horas, ...(ex ? {} : { comRedacao: true }), anulada: 'fora', pagina: pag, versoes: [{ nome: 'Única', prova, gabarito, chave: base, linguas: Object.fromEntries(LINGUAS.map(([n], i) => [n, linguas[i]])) }], conferidoEm: HOJE });
  } catch (e) {
    console.log(`fora: uerj ${quando}: ${e.message}`);
  }
}
gravar('uerj', provas);
