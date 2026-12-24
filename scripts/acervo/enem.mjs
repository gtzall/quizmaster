import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { chave, FONTES, gravar, HOJE, pagina, textoPdf } from './fonte.mjs';
import { bate, cadernos } from './itens.mjs';

const BASE = 'https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos/';
const NOMES = { LC: 'Linguagens', CH: 'Ciências Humanas', CN: 'Ciências da Natureza', MT: 'Matemática' };
const [de = 2009, ate = 2026] = process.argv.slice(2).map(Number);

const ordem = ano => (ano >= 2017 ? ['LC', 'CH', 'CN', 'MT'] : ano === 2009 ? ['CN', 'CH', 'LC', 'MT'] : ['CH', 'CN', 'LC', 'MT']);

/** Every booklet of a page with its key: the heading, the first booklet and the key right after it. */
function listar(html, base) {
  const out = [];
  let secao = '';
  let atual = null;
  for (const m of html.matchAll(/<(h[2-5]|strong|p|li|span|div)[^>]*>\s*([^<]{4,90})\s*<|href="([^"]+\.pdf)"/gi)) {
    const t = m[2]?.replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim().replace(/^Dia (\d)/, '$1º Dia');
    if (t && /^(Aplica|Reaplica|2ª aplica)/i.test(t)) secao = t;
    else if (t) {
      const [, dia, cad, cor] = /(\d)º Dia\s*[-–]?\s*Caderno (\d+)\s*[-–]\s*(Azul|Amarelo|Branco|Rosa|Cinza|Verde)\b/i.exec(t) ?? [];
      if (dia) out.push((atual = { titulo: t, secao, dia: Number(dia), cad, cor, pdfs: [] }));
      else if (/caderno/i.test(t)) atual = null;
    } else if (m[3] && atual) atual.pdfs.push(new URL(m[3], base).href);
  }
  return out.filter(x => !/ledor|ampliada|braile|libras|videoprova|nvda|dosvox/i.test(x.titulo + x.pdfs[0]) && x.pdfs.length > 1);
}

const tipo = x => {
  const t = `${x.titulo} ${x.secao}`;
  if (/bel[ée]m/i.test(t)) return ['belem', 'Belém, Ananindeua e Marituba'];
  if (/digital/i.test(t)) return ['digital', 'Aplicação digital'];
  if (/2ª aplica/i.test(t)) return ['segunda', 'Segunda aplicação'];
  if (/reaplica|ppl/i.test(t)) return ['ppl', 'Reaplicação e PPL'];
  return ['', null];
};

/** The key of a 2010 booklet, written the way the key files of the other years are. */
function daTabela(tabela, areas, cor, primeira) {
  return areas.map((area, i) => {
    const itens = c => c.lugares.flatMap(l => Object.values(l).map(x => x.item)).sort().join();
    const azul = tabela.find(c => c.prova === { CH: '85', CN: '89', LC: '95', MT: '99' }[area]);
    const c = tabela.find(c => c.area === area && c.cor === cor.toUpperCase() && itens(c) === itens(azul));
    if (!c) throw new Error('sem caderno na tabela');
    const l = x => (/[A-E]/.test(x.letra) ? x.letra : '*');
    return c.lugares.map((x, k) => `${primeira + i * 45 + k} ${x[''] ? l(x['']) : `${l(x['Inglês'])} ${l(x.Espanhol)}`}`).join('\n');
  }).join('\n');
}

const provas = [];
const mapa = {};
for (let ano = de; ano <= ate; ano++) {
  const PAGINA = BASE + ano;
  const tabela = cadernos(ano);
  const grupos = new Map();
  for (const x of listar(await pagina(PAGINA), PAGINA)) {
    const [sufixo, nome] = tipo(x);
    const k = `enem-${ano}-dia${x.dia}${sufixo ? `-${sufixo}` : ''}`;
    (grupos.get(k) ?? grupos.set(k, { nome, dia: x.dia, itens: [] }).get(k)).itens.push(x);
  }
  for (const [id, g] of grupos) {
    const areas = g.dia === 1 ? ordem(ano).slice(0, 2) : ordem(ano).slice(2);
    const primeira = g.dia === 1 ? 1 : 91;
    const versoes = [];
    for (const x of g.itens) {
      // The adapted copies repeat the heading of the booklet they come from.
      if (g.itens.find(y => y.cad === x.cad && y.cor === x.cor && /_(ingles|espanhol)/.exec(y.pdfs[0])?.[1] === /_(ingles|espanhol)/.exec(x.pdfs[0])?.[1]) !== x) continue;
      const digital = /_(ingles|espanhol)\.pdf$/.exec(x.pdfs[0])?.[1];
      const lingua = digital && { ingles: 'Inglês', espanhol: 'Espanhol' }[digital];
      const nome = `${x.cor[0].toUpperCase()}${x.cor.slice(1).toLowerCase()}${lingua ? `, ${lingua}` : ''}${versoes.some(v => v.nome === x.cor) ? ` ${x.cad}` : ''}`;
      try {
        const gabarito = x.pdfs.find((u, i) => i > 0 && /gab|gb_|dia\d_|cad|_GAB/i.test(u)) ?? x.pdfs.at(-1);
        let texto = (await textoPdf(gabarito, '-raw')).replace(/anulad[ao]/gi, '*').replace(/\*(?=[A-E]\b)/g, ''); // "*A" is a letter INEP put right
        // A number alone on its line is how the 2020 keys show an annulled question. The item table has to agree, below.
        let vazias = [];
        texto = texto.replace(/\*\s+Quest/g, 'Quest').replace(/^[ \t]*(\d{1,3})[ \t]*\r?\n(?=\s*\d)/gm, (m, n) => (Number(n) >= primeira && Number(n) < primeira + 90 ? (vazias.push(Number(n)), '\n') : m));
        if (/com_gab/.test(gabarito)) texto = texto.split('\f').filter(p => (p.match(/(?<!\S)\d{1,3}\s+[A-E*](?!\S)/g) ?? []).length > 30).at(-1) ?? '';
        // The 2010 answers are marked inside the booklet itself, so the letters come from INEP's item table: the booklet of
        // that colour with the same items as the blue one that niveis.mjs proved.
        if (ano === 2010) texto = daTabela(tabela, areas, x.cor, primeira);
        const linhas = [...texto.matchAll(/(?<!\S)(\d{1,3})\s+([A-E*])(?:[ \t]+([A-E*]))?(?!\S)/g)].map(m => [Number(m[1]), m[2], m[3]]);
        const pares = [];
        const linguas = { 'Inglês': [], Espanhol: [] };
        if (ano === 2009) {
          // One file per day with the four colours side by side: the same number comes four times on each line.
          const coluna = g.itens.indexOf(x);
          const vezes = new Map();
          for (const [n, l] of linhas) {
            const v = vezes.get(n) ?? 0;
            vezes.set(n, v + 1);
            if (v === coluna) pares.push([n, l]);
          }
        } else {
          for (const [n, a, b] of linhas) {
            if (b) {
              linguas['Inglês'].push([n, a]);
              linguas.Espanhol.push([n, b]);
              pares.push([n, '.']);
            } else pares.push([n, a]);
          }
        }
        if (g.itens.some(y => y !== x && y.cor === x.cor && !/digital/.test(id)) && !new RegExp(`caderno\\W{0,3}0?${x.cad}\\b`, 'i').test(texto)) throw new Error('o arquivo do gabarito é de outro caderno');
        vazias = vazias.filter(n => !pares.some(p => p[0] === n));
        for (const n of vazias) pares.push([n, '*']);
        const v = { nome, prova: x.pdfs[0], gabarito, chave: chave(pares, primeira, primeira + 89) };
        const abertas = linguas['Inglês'].map(([n]) => n);
        if (abertas.length) {
          if (abertas.length !== 5) throw new Error(`${abertas.length} questões de língua`);
          v.linguas = Object.fromEntries(Object.entries(linguas).map(([n, p]) => [n, chave(p, Math.min(...abertas), Math.max(...abertas))]));
        }
        // The key file has to say the same as INEP's item table, area by area, or the version stays out.
        if (tabela) {
          const codigos = areas.map((area, i) => {
            const trecho = v.chave.slice(i * 45, i * 45 + 45);
            const c = tabela.filter(c => c.area === area && c.cor === x.cor.toUpperCase()).map(c => [c, bate(c, trecho, trecho.includes('.') ? v.linguas : {}, lingua)]).find(([, n]) => n >= 38);
            if (!c) throw new Error(`o gabarito não bate com os microdados em ${NOMES[area]}`);
            for (const n of vazias) if (n >= primeira + i * 45 && n < primeira + i * 45 + 45 && /[A-E]/.test(c[0].lugares[n - primeira - i * 45]['']?.letra)) throw new Error(`questão ${n} sem letra`);
            return c[0].prova;
          });
          mapa[`${id} ${nome}`] = codigos;
        }
        versoes.push(v);
      } catch (e) {
        console.log(`fora: ${id} ${nome}: ${e.message}`);
      }
    }
    if (!versoes.length) continue;
    let minutos = null;
    let comRedacao;
    try {
      const capa = (await textoPdf(versoes[0].prova, '-raw', '-l', '2')).normalize('NFC').replace(/\s+/g, ' ');
      // Some covers come out with most letters 29 places off, and the time itself in plain letters.
      const m = /(?:tempodispon.vel|WHPSRGLVSRQ.YHO).{0,30}?(quatro|cinco)horas(etrinta)?/i.exec(capa.replace(/ /g, ''));
      if (m) minutos = { quatro: 240, cinco: 300 }[m[1].toLowerCase()] + (m[2] ? 30 : 0);
      if (/reda[çc][ãa]o/i.test(capa)) comRedacao = true;
      if (!m) console.log(`${id}: sem duração na capa`);
    } catch (e) {
      console.log(`${id}: capa não abriu (${e.message})`);
    }
    provas.push({
      id, banca: 'enem', ano, nome: `${g.dia}º dia`, ...(g.nome ? { aplicacao: g.nome } : {}), de: primeira, letras: 5,
      blocos: areas.map((a, i) => ({ nome: NOMES[a], de: primeira + i * 45, ate: primeira + i * 45 + 44 })),
      minutos, ...(comRedacao ? { comRedacao } : {}), anulada: 'fora', pagina: PAGINA, versoes, conferidoEm: HOJE,
    });
    console.log(id, minutos, versoes.map(v => v.nome).join(' | '));
  }
}
// A cover that is only a picture takes the time of the same day in another sitting of that year: the edict gives one time for both.
// In 2020 only the digital booklet of day 1 has it in letters: "cinco horas e trinta minutos".
for (const p of provas) if (!p.minutos) p.minutos = provas.find(o => o.ano === p.ano && o.nome === p.nome && o.minutos)?.minutos ?? (p.id.startsWith('enem-2020-dia1') ? 330 : null);
// The covers of 2020 are drawn, so the word was never read there. The essay is on page 19 of both booklets.
for (const p of provas) if (/^enem-2020-dia1(-ppl)?$/.test(p.id)) p.comRedacao = true;
gravar('enem', provas);
writeFileSync(path.join(FONTES, 'enem-cadernos.json'), JSON.stringify(mapa, null, 1));
