import { chave, gravar, HOJE, links, pagina, textoPdf } from './fonte.mjs';

const PAGINA = 'https://www.vestibular.ita.br/provas.htm';
const NOMES = ['Física', 'Inglês', 'Português', 'Matemática', 'Química'];

/** Headings of the key and where each one starts on its line. */
function colunas(linhas) {
  const i = linhas.findIndex(l => l.includes('Física') && l.includes('Química'));
  return { i, nomes: NOMES.filter(n => linhas[i].includes(n)).sort((a, b) => linhas[i].indexOf(a) - linhas[i].indexOf(b)) };
}

const todos = links(await pagina(PAGINA), PAGINA).filter(l => l.url.endsWith('.pdf'));
const urlDe = nome => todos.find(l => l.url.endsWith(`/${nome}.pdf`))?.url ?? (() => { throw new Error(`sem ${nome}`); })();
const provas = [];

for (let ano = 2008; ano <= 2026; ano++) {
  const gabarito = urlDe(`gabarito_${ano}`);
  const linhas = (await textoPdf(gabarito)).split('\n');
  const { i, nomes } = colunas(linhas);
  const pares = linhas.slice(i + 1).flatMap(l => [...l.matchAll(/(?<![\d.])(\d{1,2})(?:\s*\(\*+\)(?=\s+[A-E*]))?\s+([A-E]|\(?\*+\)?)(?=\s|$)/g)].map(m => ({ n: Number(m[1]), l: m[2].includes('*') ? '*' : m[2], x: m.index })));
  const base = { banca: 'ita', ano, letras: 5, anulada: 'certa', pagina: PAGINA, conferidoEm: HOJE };

  if (ano >= 2019) {
    // One booklet, numbered straight through. Each subject is a run of numbers under its heading.
    const total = Math.max(...pares.map(p => p.n));
    // 70 questions until 2022 (English has 10), 12 per subject since.
    const tamanho = nome => (total === 70 ? (nome === 'Inglês' ? 10 : 15) : 12);
    let de = 1;
    const blocos = nomes.map(nome => ({ nome, de, ate: (de += tamanho(nome)) - 1 }));
    if (de !== total + 1) throw new Error(`${ano}: ${total} questões não fecham com ${nomes.length} matérias`);
    for (const b of blocos) {
      // The first number of a subject has to stand under its own heading.
      const x = pares.find(p => p.n === b.de)?.x ?? -99;
      const perto = nomes.toSorted((p, q) => Math.abs(linhas[i].indexOf(p) - x) - Math.abs(linhas[i].indexOf(q) - x))[0];
      if (perto !== b.nome) throw new Error(`${ano}: a ${b.de} está sob ${perto}, não ${b.nome}`);
    }
    const k = chave(pares.map(p => [p.n, p.l]), 1, total);
    provas.push({ id: `ita-${ano}-fase1`, nome: '1ª fase', de: 1, blocos, minutos: null, versoes: [{ nome: 'Única', prova: urlDe(`${ano}_fase1`), gabarito, chave: k }], ...base });
    continue;
  }
  // One booklet per subject. Portuguese runs 21 to 40 after English, the rest 1 to 20.
  const porColuna = nomes.filter(n => n !== 'Português');
  const usados = new Map(nomes.map(n => [n, []]));
  for (const p of pares) {
    if (p.n > 20) {
      usados.get('Português').push([p.n, p.l]);
      continue;
    }
    // Same number, read left to right: Physics, English, Mathematics, Chemistry.
    const nome = porColuna.find(n => !usados.get(n).some(([q]) => q === p.n));
    if (!nome) throw new Error(`${ano}: questão ${p.n} sobrando`);
    usados.get(nome).push([p.n, p.l]);
  }
  for (const nome of ['Matemática', 'Física', 'Química', 'Inglês', 'Português']) {
    const slug = nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const [de, ate] = nome === 'Português' ? [21, 40] : [1, 20];
    provas.push({ id: `ita-${ano}-${slug}`, nome, de, blocos: [{ nome, de, ate }], minutos: null, versoes: [{ nome: 'Única', prova: urlDe(`${slug}_${ano}`), gabarito, chave: chave(usados.get(nome), de, ate) }], ...base });
  }
}
gravar('ita', provas);
