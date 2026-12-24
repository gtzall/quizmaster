import { chave, gravar, HOJE, links, pagina, textoPdf } from './fonte.mjs';

const PAGINA = 'https://www.ime.eb.mil.br/vestibular-e-concursos/cfg-ensino-medio/provas-anteriores-cfg';
const pdfs = links(await pagina(PAGINA), PAGINA).filter(l => /\.pdf$/i.test(l.url));

/** Keys that are a picture or carry corrections pasted over the text, typed from the official file and checked by eye. */
const A_OLHO = {
  'CFG_Gabarito_Final_Portugues_Ingles.pdf': 'BEAEBECCDDDCABECDCBEEBADCAEBAACDCDCDCDCB',
  'CFG-Objetiva-2016-2017-Gabarito.pdf': 'CDCEBDABBDACAEECC*CABCAEDEACCBCBDEACADCB',
  'CFG-Objetiva-2015-2016-Gabarito.pdf': 'CAEADEDBECAECDDEBCBBDDCADDDEACCDE*BEACBD',
};

/** Reads the file in the order it was written: by position, a cell can slide to the next line and still look right. */
async function ler(url) {
  const nome = url.split('/').pop();
  if (A_OLHO[nome]) return A_OLHO[nome];
  if (/preliminar/i.test(nome)) throw new Error('gabarito preliminar');
  const texto = (await textoPdf(url, '-raw')).split(/\bOBS:|Este gabarito/)[0].replace(/\(\d,\d\)/g, ' ').replace(/anulad[ao]s?/gi, '*');
  const par = /(?<![\d/.-])(\d{1,2})\s+([A-E*])(?=\s|$)/g;
  const sobra = /(?:^|\s)[B-D*](?=\s|$)/.exec(texto.slice(texto.search(par)).replace(par, ' ').replace(/(\s+[A-ZÁÍ](?=\s)){6,}/g, ' ').replace(/CA CFG|M ?ATEM.*|QU.M ?ICA/g, ' '));
  if (sobra) throw new Error(`sobra "${sobra[0].trim()}" fora da tabela`);
  return chave([...texto.matchAll(par)].map(m => [Number(m[1]), m[2]]), 1, 40);
}

/** Time allowed and, for the languages, where English starts, as the booklet says them. */
async function capa(url) {
  const t = (await textoPdf(url, '-raw')).normalize('NFC').replace(/\s+/g, ' ');
  const horas = Number(/limitado a (\d+)/.exec(t)?.[1]);
  const [, ingles] = /ingl[êe]s é constituída de .{0,80}?numeradas de (\d+) a 40/i.exec(t) ?? [];
  return { minutos: horas ? horas * 60 : null, ingles: ingles ? Number(ingles) : null };
}

const provas = [];
for (let i = 0; i < pdfs.length - 1; i++) {
  const [l, g] = [pdfs[i], pdfs[i + 1]];
  if (!/gabarito/i.test(g.texto + g.url) || !/^Prova$|^Portugu/.test(l.texto) || /ingles_2007|\/Gabarito\.pdf$/.test(l.url + g.url)) continue;
  const objetiva = !/^Portugu/.test(l.texto);
  // "2015-2016", "2024-2025" or, in old files, only the year the exam was taken.
  const par = /(20\d\d)[-_](?:20)?(\d\d)(?!\d)/.exec(l.url) ?? /(20\d\d)[-_](?:20)?(\d\d)(?!\d)/.exec(g.url);
  const ano = par && Number(par[2]) === (Number(par[1]) + 1) % 100 ? Number(par[1]) + 1 : Number(/_(20\d\d)(?:_final)?\.pdf$/i.exec(g.url)?.[1] ?? /\/(20\d\d)_Port/.exec(g.url)?.[1] ?? 2012) + 1;
  try {
    const c = await capa(l.url);
    // The keys show 1 to 15 and 16 to 40 in 2016, and 20 of each from 2017 on. Older ones only where the booklet says it.
    const ingles = ano >= 2017 ? 21 : ano === 2016 || ano === 2012 ? 16 : c.ingles;
    provas.push({
      id: `ime-${ano}-${objetiva ? 'objetiva' : 'linguas'}`,
      banca: 'ime',
      ano,
      nome: objetiva ? '1ª fase, objetiva' : '2ª fase, Português e Inglês',
      de: 1,
      letras: 5,
      blocos: objetiva ? [{ nome: 'Matemática', de: 1, ate: 15 }, { nome: 'Física', de: 16, ate: 30 }, { nome: 'Química', de: 31, ate: 40 }] : ingles ? [{ nome: 'Português', de: 1, ate: ingles - 1 }, { nome: 'Inglês', de: ingles, ate: 40 }] : [],
      minutos: c.minutos,
      anulada: 'fora',
      pagina: PAGINA,
      versoes: [{ nome: 'Única', prova: l.url, gabarito: g.url, chave: await ler(g.url) }],
      conferidoEm: HOJE,
    });
  } catch (e) {
    console.log(`fora: ime ${ano} ${l.texto}: ${e.message} ${g.url.split('/').slice(-2).join('/')}`);
  }
}
gravar('ime', provas);
