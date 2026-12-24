import { chave, gravar, HOJE, links, pagina, textoPdf } from './fonte.mjs';

const SITE = 'https://www.comvest.unicamp.br/';
/** Official page with the booklets and keys of each year. 2023 lists its booklets but no key, so it stays out. */
const PAGINAS = {
  2027: 'ingresso-2027/vestibular-2027/provas-e-gabaritos-vestibular-2027/',
  2026: 'ingresso-2026/vestibular-2026/provas-e-gabaritos-vestibular-2026/',
  2025: 'ingresso-2025/vestibular-2025/area-doa-candidatoa/',
  2024: 'ingresso-2024/vestibular-2024-2/area-doa-candidatoa/',
  2022: 'ingresso-2022/vestibular-2022/provas/',
  2021: 'ingresso-2021-comvest/vestibular-2021/provas/',
  2020: 'vestibular-2020/provas/',
  2019: 'vestibular-2019/provas/',
};

const provas = [];
for (const [a, onde] of Object.entries(PAGINAS)) {
  const ano = Number(a);
  try {
    const todos = links(await pagina(SITE + onde), SITE + onde).map(l => l.url);
    const cadernos = [...new Set(todos.filter(u => new RegExp(`vest${ano}/F1/f1_?${ano}_?[A-Z]_[A-Z]\\.pdf$`, 'i').test(u)))];
    const arquivos = [...new Set(todos.filter(u => /uploads\/\d{4}\/\d\d\/[^/]*\.pdf$/i.test(u) && (/gabarito/i.test(u) || /\/[A-Z]_[A-Z]\.pdf$/.test(u))))];
    const chaves = new Map();
    for (const g of arquivos) {
      for (const folha of (await textoPdf(g, '-raw')).split('\f')) {
        const [, x, y] = /PROVAS\s+([A-Z])\s+e\s+([A-Z])/.exec(folha) ?? [];
        if (!x) continue;
        const pares = [...folha.matchAll(/(?<!\S)(\d\d)\s+([A-D*])(?!\S)/g)].map(m => [Number(m[1]), m[2]]);
        chaves.set(`${x}_${y}`, { gabarito: g, chave: chave(pares, 1, pares.length) });
      }
    }
    // In 2021 the exam was split in two days, one for each area.
    const grupos = ano === 2021 ? { 'dia1': /[EFJK]_[GHLM]\.pdf$/, 'dia2': /[QRST]_[ZYXW]\.pdf$/ } : { fase1: /\.pdf$/ };
    for (const [sufixo, re] of Object.entries(grupos)) {
      const versoes = cadernos.filter(u => re.test(u)).map(prova => {
        const nome = /([A-Z]_[A-Z])\.pdf$/.exec(prova)[1];
        if (!chaves.has(nome)) throw new Error(`sem gabarito para ${nome}`);
        return { nome: nome.replace('_', ' e '), prova, ...chaves.get(nome) };
      });
      if (versoes.length !== 4) throw new Error(`${versoes.length} cadernos, ${[...chaves.keys()]}`);
      const capa = (await textoPdf(versoes[0].prova, '-raw', '-l', '2')).replace(/\s+/g, ' ');
      const horas = Number(/duração total da prova é de (\d) horas/i.exec(capa)?.[1]);
      console.log(ano, sufixo, versoes[0].chave.length, horas);
      const nome = { fase1: '1ª fase', dia1: '1ª fase, Humanas, Artes, Exatas e Tecnológicas', dia2: '1ª fase, Biológicas e Saúde' }[sufixo];
      provas.push({ id: `unicamp-${ano}-${sufixo}`, banca: 'unicamp', ano, nome, de: 1, letras: 4, blocos: [], minutos: horas ? horas * 60 : null, anulada: 'certa', pagina: SITE + onde, versoes, conferidoEm: HOJE });
    }
  } catch (e) {
    console.log(`fora: unicamp ${ano}: ${e.message}`);
  }
}
gravar('unicamp', provas);
