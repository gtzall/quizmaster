import { TOPICS, type Topic } from './topics';
import type { Question } from './types';

/**
 * Finds the topic of a question by its words. The ENEM API only gives the area,
 * which is too wide to study from. The rules are narrow on purpose: a question
 * that matches none has no topic, and the interface then talks about the area.
 */
const WORDS: Record<string, RegExp> = {
  probabilidade: /probabilidade|chance de|ao acaso|aleatoriamente/,
  contagem: /de quantas (maneiras|formas)|quantidade de maneiras|numero de maneiras|maneiras distintas|maneiras diferentes|combinac(ao|oes) (possive|distint|diferent)|anagrama|permutac/,
  estatistica: /\bmedia aritmetica|\bmediana\b|\bmoda\b|desvio padrao|variancia|media (das|dos|de) (notas|valores|alturas|idades|temperaturas)|media (diaria|mensal|anual|ponderada)/,
  escala: /\bescala (de )?1 ?:|\bna escala\b|\ba escala\b|em escala/,
  espacial: /\bvolume\b(?! de vendas)|\bcilindr|\bprisma|\bpiramide|\bcone\b|\besfera|\bcubo\b|paralelepiped|capacidade (do|da|de) (reservatorio|tanque|caixa|recipiente|copo)/,
  plana: /\barea (do|da|de|total|ocupada|maxima)|\bperimetro|\btriangul|\bretangul|\bcircunferencia|\bhexagon|\bquadrilater|\btrapezio|\bangulo/,
  funcoes: /\bfuncao\b|\bparabola|\bgrafico da|\bexponencial|\blogaritm|\blog\b|\bseno\b|\bcosseno\b|\bequacao/,
  porcentagem: /\d ?%|por cento|porcentagem|percentual|\bjuros\b/,
  proporcao: /\brazao\b|\bproporc|diretamente proporcion|inversamente proporcion|\bpor hora\b|\bkm\/h|\bconsumo medio|velocidade media/,

  genetica: /\bdna\b|\bgenes?\b|\bgenetic|\balelo|\bcromossom|\bheredit|\btransgenic|\brna\b|\bgenoma/,
  ecologia: /cadeia(s)? alimentar|teia alimentar|\becossistem|\bbioma|\bpredador|\bbiodiversidade|\bpopulac(ao|oes) de|\bespecies? (exotica|invasora|nativa)|\bdesmatamento|\bmutualis|\bparasitism/,
  ambiente: /efeito estufa|aquecimento global|chuva acida|\bpoluic|\bpoluente|\baterro|\blixo\b|\besgoto|\beutrofiz|camada de ozonio|gases (de|do) efeito/,
  saude: /\bvacina|\bvirus\b|\bbacteria|\bdoenca|\binfecc|\bsangu|\bhormoni|\binsulina|\bsistema (imun|nervoso|digest|cardio|respir)|\bmalaria|\bdengue/,
  eletricidade: /\bcircuito|corrente eletrica|\bresistor|\bresistencia eletrica|\bvoltagem|\btensao eletrica|\blampada|\bchuveiro|\btomada|\bkwh\b|\bampere|campo magnetico|\bima\b|\beletromagnet/,
  ondas: /\bondas?\b|\bfrequencia|\bcomprimento de onda|\bsom\b|\bsonor|\blente|\brefrac|\breflexao da luz|\bespelho|\blaser\b|\bluz visivel/,
  calor: /\bcalor\b|\btermic|\btemperatura|\bcaloria|\btermodinamic|energia (cinetica|potencial|mecanica|solar|eolica|termica|nuclear)|\busina/,
  mecanica: /\bforca\b|\bvelocidade\b|\baceleracao|\batrito|\bgravidade|\bnewton|\bpressao\b|\bempuxo|\balavanca|\bcolisao/,
  organica: /\bcarbono (quiral|assimetric|terciari|secundari)|\besteres?\b|\balcool\b|\betanol|\bpolimero|\bhidrocarboneto|\bpetroleo|\bgasolina|\bbiodiesel|\bisomer|\baminoacid|funcao organica|funcoes organicas/,
  solucoes: /\bsoluc(ao|oes) (aquosa|salina|diluida|de)|\bph\b|\bacid(o|a|ez)\b|\bbase forte|\bconcentracao|\bmol\b|\bmols\b|\bequilibrio quimico|\breacao quimica|\breac(ao|oes)\b|\boxid|\bcatalis|\bmassa molar|\beletrolise|\bpilha/,

  filosofia: /\bfilosof|\bplatao|\baristotel|\bsocrates|\bkant\b|\bnietzsche|\bdescartes\b|\bepicur|\bmaquiavel|\bhobbes|\blocke\b|\brousseau|\bsartre|\bestoic|\bhegel|\betica\b/,
  escravidao: /\bescrav|\bquilomb|\babolic|\btrafico negreiro|\bcativeir/,
  colonia: /\bcolonizac|\bcolonia(l|is)?\b|\bjesuit|\bcapitania|\bengenho|\bacucar|\bmineradora|\binconfiden|\bamerica portuguesa/,
  imperio: /\bdom pedro|\bd\. pedro|\bimperio (do brasil|brasileiro)|\bregencia|\bsegundo reinado|\bconstituicao de 1824|\bindependencia do brasil|\bguerra do paraguai|d\. joao/,
  ditadura: /\bditadura|\bregime militar|\bato institucional|\bai-5|\bdiretas ja|\banistia|\bcensura\b/,
  vargas: /\bvargas\b|\bgetulio|\bestado novo|\btrabalhismo|\bprimeira republica|\brepublica velha|\bcoronel|\bcoroneis|\btenentis|\bcafeicult/,
  guerras: /\bguerra (mundial|fria)|\bnazis|\bfascis|\bhitler|\bholocaust|\buniao sovietica|\burss\b|\brevolucao russa|\bmuro de berlim|\bapartheid|\bdescoloniz/,
  cidades: /\burban(o|a|os|as|iza)|\bmetropol|\bfavel|\bperiferi|\bregiao metropolitana|\bmobilidade/,
  campo: /\bagricultura|\bagronegocio|\bagrari|\blatifundi|\bruralista|\brural\b|\bcamponeses|\bagrotoxic|\bterra(s)? indigena|\bassentament|\bsoja\b/,
  natureza: /\bclima(s|tico|tica)?\b|\brelevo|\bmassa(s)? de ar|\bbacia(s)? hidrograf|\berosao|\bplacas tectonic|\bchuva|\bsolos?\b|\bcerrado|\bcaatinga|\bplanalto/,
  globalizacao: /\bglobalizac|\bmultinaciona|\btransnaciona|\bneoliberal|\bindustrializac|\bblocos? economico|\bcomercio (mundial|internacional)|\bfluxos?\b|\bmercosul|\bmigrac|\bmigrante|\bimigrante|\brefugiad/,
  cidadania: /\bcidadania|\bdireitos (humanos|civis|politicos|sociais|trabalhistas)|\bdemocra|\bestatuto|\bconstituicao\b|\bmovimentos? socia|\bmovimento negro|\bfeminis|\bpatrimonio (cultural|historico|imaterial)/,

  variacao: /\bvariac(ao|oes) linguistic|\bvariedades? linguistic|\bnorma[- ]padrao|\bnorma culta|\blinguagem (coloquial|informal|formal)|\bregionalism|\bgirias?\b|\bportugues brasileiro|\bmarcas? (de )?oralidade|\bregistro (formal|informal)|\bfalantes?\b/,
  figuras: /\bmetafor|\bmetonim|\bironia|\bironic|\bhiperbol|\beufemism|\bantitese|\bparadox|\bpersonificac|\bfiguras? de linguagem|\bcomparacao\b|\bpolissem|\bsentido figurado|\bduplo sentido/,
  publicidade: /\bcampanha\b|\bpublicit|\bpropaganda|\banuncio|\bcartaz/,
  midia: /\binternet|\bredes sociais|\bhipertexto|\be-mail|\bblog|\btecnologias? (da|de|digita)|\bvirtual|\bdigita(l|is)\b/,
  corpo: /\besport|\bfutebol|\bdanca|\bginastic|\batividade(s)? fisic|\bexercicios? fisic|\bjogos? (olimpic|cooperativ)|\bcapoeira/,
  artes: /\bpintura|\bpintor|\bescultur|\bobra(s)? de arte|\barte (moderna|contemporanea|rupestre|popular)|\bartista|\bquadro\b|\bmuseu|\bcancao|\bmusic|\bgrafite|\bvanguarda|\bcubis|\bteatro/,
  poesia: /\bpoema|\bpoesia|\bpoeta|\bpoetic|\beu lirico|\bversos?\b|\bsoneto|\bestrofe/,
  prosa: /\bromance\b|\bnarrador|\bcontos?\b|\bcronica|\bpersonagem|\bpersonagens|\bficcao|\bnarrativa|\bmachado de assis|\bclarice|\bguimaraes rosa/,
  argumentacao: /\bargument|\bponto de vista|\bopiniao|\beditorial|\bartigo de opiniao|\btese\b/,
};

const flat = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/!\[[^\]]*\]\([^)]*\)/g, ' ');

const count = (text: string, words: RegExp) => text.match(new RegExp(words.source, 'g'))?.length ?? 0;

/**
 * The topic named most. One mention in the command is enough; the text above it
 * has to insist, because a passing word says little.
 */
export function topicOf(q: Pick<Question, 'id' | 'area' | 'context' | 'prompt' | 'alternatives'>): Topic | null {
  const command = flat(`${q.prompt} ${q.alternatives.map(a => a.text).join(' ')}`);
  const context = flat(q.context);
  let best: Topic | null = null;
  let most = 1;
  for (const x of TOPICS) {
    if (x.area !== q.area) continue;
    const score = 2 * count(command, WORDS[x.id]) + count(context, WORDS[x.id]);
    if (score > most) [best, most] = [x, score];
  }
  return best;
}
