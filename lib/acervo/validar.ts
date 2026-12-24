import { BANCAS, quantas, type Prova } from './tipos';

/** Hosts of the boards themselves. A key from anywhere else is refused. */
export const OFICIAIS = ['download.inep.gov.br', 'www.gov.br', 'provaopaulistaseriado.vunesp.com.br', 'stcdndev.blob.core.windows.net', 'vncdndev.azureedge.net', 'www.fuvest.br', 'www.comvest.unicamp.br', 'vestibular.unesp.br', 'www.vestibular.ita.br', 'www.ime.eb.mil.br', 'www.vestibular.uerj.br'];

const oficial = (link: unknown) => {
  try {
    const u = new URL(String(link));
    return /^https?:$/.test(u.protocol) && OFICIAIS.includes(u.hostname);
  } catch {
    return false;
  }
};

/** Everything wrong with the collection, in words. An empty list means it can ship. */
export function problemas(provas: readonly Prova[]): string[] {
  const out: string[] = [];
  const ids = new Set<string>();
  for (const p of provas) {
    const diz = (o: string) => out.push(`${p.id}: ${o}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.id) || !p.id.startsWith(`${p.banca}-${p.ano}`)) diz('id fora do padrão');
    if (ids.has(p.id)) diz('id repetido');
    ids.add(p.id);
    if (!BANCAS.includes(p.banca)) diz('banca desconhecida');
    if (!oficial(p.pagina)) diz('página oficial ausente');
    if (!/^\d{4}-\d\d-\d\d$/.test(p.conferidoEm)) diz('sem data de conferência');
    if (p.minutos !== null && !(p.minutos >= 60 && p.minutos <= 360)) diz(`duração estranha: ${p.minutos}`);
    if (!p.versoes.length) {
      diz('sem versão');
      continue;
    }
    const n = quantas(p);
    const letras = 'ABCDE'.slice(0, p.letras);
    const nomes = new Set<string>();
    for (const v of p.versoes) {
      const em = (o: string) => diz(`versão ${v.nome}, ${o}`);
      if (nomes.has(v.nome)) em('nome repetido');
      nomes.add(v.nome);
      if (!oficial(v.prova)) em('link da prova ausente');
      if (!oficial(v.gabarito)) em('link do gabarito ausente');
      if (v.chave.length !== n) em(`${v.chave.length} respostas em vez de ${n}`);
      const ruim = [...v.chave].findIndex(c => !`${letras}*.`.includes(c));
      if (ruim >= 0) em(`letra impossível na questão ${p.de + ruim}: ${v.chave[ruim]}`);
      const abertas = [...v.chave].filter(c => c === '.').length;
      const linguas = Object.entries(v.linguas ?? {});
      if (abertas ? linguas.length < 2 : linguas.length) em('línguas não batem com a chave');
      for (const [nome, k] of linguas) if (k.length !== abertas || [...k].some(c => !`${letras}*`.includes(c))) em(`chave de ${nome} errada`);
      if (Object.keys(v.linguas ?? {}).join() !== Object.keys(p.versoes[0].linguas ?? {}).join()) em('línguas diferentes da primeira versão');
      if ([...v.chave].filter(c => c === '*').length > n / 10) em('anuladas demais');
    }
    // The ranges cover the booklet once, in order.
    let proxima = p.de;
    for (const b of p.blocos) {
      if (!b.nome || b.de !== proxima || b.ate < b.de) diz(`bloco ${b.nome} começa na ${b.de}, devia ser na ${proxima}`);
      proxima = b.ate + 1;
    }
    if (p.blocos.length && proxima !== p.de + n) diz(`blocos vão até a ${proxima - 1}, a prova até a ${p.de + n - 1}`);
  }
  return out;
}
