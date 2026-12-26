/**
 * The five competencies and the reasons for a zero, in our own words, from "A Redação do Enem 2026, Cartilha do(a)
 * Participante" (INEP, September 2026), read on 2026-12-24. The page numbers are the ones printed in it.
 */
export const CARTILHA = {
  nome: 'Cartilha do Participante 2026',
  url: 'https://download.inep.gov.br/publicacoes/institucionais/avaliacoes_e_exames_da_educacao_basica/cartilha_enem_2026.pdf',
  pagina: 'https://www.gov.br/inep/pt-br/centrais-de-conteudo/acervo-linha-editorial/publicacoes-institucionais/avaliacoes-e-exames-da-educacao-basica/a-redacao-do-enem-2026-cartilha-do-a-participante',
  lidaEm: '2026-12-24',
};
/** The cover is page 1 of the file, and the printed 5 is the seventh. */
export const naCartilha = (p: number) => `${CARTILHA.url}#page=${p + 2}`;

export type Lente = 'longas' | 'tema' | 'primeiras' | 'repetidas' | 'final';
export interface Pergunta {
  id: string;
  texto: string;
  /** What to do in the next essay when the answer is no. */
  treino: string;
  /** Ticked, it takes points away. */
  contra?: true;
}
export interface Competencia {
  numero: string;
  nome: string;
  curto: string;
  oque: string;
  pagina: number;
  lente: Lente;
  /** What the pen marked. */
  destaque: string;
  /** What to say when it found nothing to mark. */
  nada: string;
  perguntas: Pergunta[];
  /** From 200 down to 0. */
  niveis: [string, string, string, string, string, string];
}

export const COMPETENCIAS: readonly Competencia[] = [
  {
    numero: 'I',
    nome: 'Escrita formal',
    curto: 'Escrita',
    oque: 'Frases bem montadas e português formal: ortografia, acento, vírgula, concordância, regência e crase.',
    pagina: 12,
    lente: 'longas',
    destaque: 'Com onda embaixo, frases com mais de 35 palavras. É nelas que a vírgula costuma se perder.',
    nada: 'Nenhuma frase sua passa de 35 palavras, onde a vírgula costuma se perder.',
    perguntas: [
      { id: 'c1-frases', texto: 'Li em voz alta e toda frase tem começo, meio e fim, sem ficar cortada nem emendada por vírgula.', treino: 'Leia em voz alta e ponha ponto-final onde a ideia acaba.' },
      { id: 'c1-gramatica', texto: 'Conferi acento, crase, concordância e regência frase por frase.', treino: 'Faça uma leitura só para concordância e crase, sem olhar as ideias.' },
      { id: 'c1-formal', texto: 'Não tem gíria nem jeito de conversa.', treino: 'Troque marcas de fala, como “a gente” e “tipo”, por formas da escrita formal.' },
      { id: 'c1-periodos', texto: 'Usei períodos com mais de uma oração, e eles continuam claros.', treino: 'Junte duas frases curtas com “embora”, “já que” ou “de modo que”.' },
    ],
    niveis: ['Quase nenhum erro, e nenhum que se repete.', 'Poucos erros de gramática ou de escrita.', 'Alguns erros, e o texto continua firme.', 'Muitos erros, ou palavras de conversa.', 'Erros de todo tipo, do começo ao fim.', 'Não mostra conhecer a escrita formal.'],
  },
  {
    numero: 'II',
    nome: 'Tema e repertório',
    curto: 'Tema',
    oque: 'Falar do tema inteiro, num texto que defende uma opinião, com conhecimento seu que ajude a provar.',
    pagina: 14,
    lente: 'tema',
    destaque: 'Circuladas, as palavras do tema que aparecem no texto. Um parágrafo sem nenhuma pede uma segunda leitura.',
    nada: 'Nenhuma palavra da frase do tema aparece no texto. Vale uma segunda leitura.',
    perguntas: [
      { id: 'c2-recorte', texto: 'Tratei de todas as partes da frase do tema, não só do assunto geral.', treino: 'Antes de escrever, separe a frase do tema em partes e use todas.' },
      { id: 'c2-opiniao', texto: 'A minha opinião aparece logo no começo.', treino: 'Escreva a tese numa frase só e ponha essa frase no primeiro parágrafo.' },
      { id: 'c2-repertorio', texto: 'Trouxe um fato, livro, filme, lei ou vivência que não estava nos textos da prova, e expliquei o que tem a ver.', treino: 'Escolha um repertório que só sirva para este tema e explique a ligação.' },
      { id: 'c2-partes', texto: 'Tem introdução, argumentos e conclusão.', treino: 'Planeje quatro parágrafos antes de começar.' },
      { id: 'c2-tangencia', texto: 'Só falei do assunto geral e deixei o tema de lado (isso é tangenciar).', treino: 'Volte à frase do tema a cada parágrafo.', contra: true },
    ],
    niveis: [
      'Argumenta com firmeza, com repertório que ajuda a provar, e domina o tipo de texto.',
      'Argumenta com firmeza e tem as três partes bem feitas.',
      'Tem as três partes, mas os argumentos são os que todo mundo usaria.',
      'Copia trechos dos textos da prova, ou falta uma das três partes.',
      'Só encosta no tema, ou mistura muito com outro tipo de texto.',
      'Fugiu do tema ou não é dissertativo-argumentativo. Zera a redação.',
    ],
  },
  {
    numero: 'III',
    nome: 'Projeto de texto',
    curto: 'Projeto',
    oque: 'Argumentos escolhidos, em boa ordem e explicados até o fim, todos a favor da mesma opinião.',
    pagina: 28,
    lente: 'primeiras',
    destaque: 'Sublinhada, a primeira frase de cada parágrafo. Lidas em sequência, elas devem contar o seu plano.',
    nada: 'Não há texto para sublinhar.',
    perguntas: [
      { id: 'c3-ordem', texto: 'Cada parágrafo tem uma ideia, e a ordem faz sentido.', treino: 'Leia só a primeira frase de cada parágrafo e veja se elas formam um caminho.' },
      { id: 'c3-explica', texto: 'Expliquei por que cada argumento prova a minha opinião.', treino: 'Depois de cada fato, escreva uma frase que comece com “isso mostra que”.' },
      { id: 'c3-buracos', texto: 'Quem não conhece o assunto entende sem precisar adivinhar nada.', treino: 'Peça a si mesmo “por quê?” no fim de cada argumento, e responda no texto.' },
      { id: 'c3-coerente', texto: 'A conclusão combina com o que a introdução prometeu.', treino: 'Releia a introdução antes de escrever o último parágrafo.' },
    ],
    niveis: [
      'Ideias organizadas do começo ao fim, com um jeito seu de defender a opinião.',
      'Ideias organizadas, com sinais de autoria.',
      'Fica nos argumentos dos textos da prova, com pouca organização.',
      'Ideias fora de ordem ou que se contradizem.',
      'Ideias que pouco têm a ver com o tema, sem opinião defendida.',
      'Nada tem a ver com o tema, e não há opinião.',
    ],
  },
  {
    numero: 'IV',
    nome: 'Ligação das ideias',
    curto: 'Ligação',
    oque: 'Palavras que ligam frases e parágrafos e mostram a relação entre eles, sem repetição e sem enfeite.',
    pagina: 31,
    lente: 'repetidas',
    destaque: 'Circuladas, palavras longas que aparecem quatro vezes ou mais. Repetir a palavra do tema é normal.',
    nada: 'Nenhuma palavra longa aparece quatro vezes ou mais.',
    perguntas: [
      { id: 'c4-paragrafos', texto: 'Cada parágrafo começa ligado ao anterior.', treino: 'Comece os parágrafos 2, 3 e 4 com uma ligação que diga a relação com o anterior.' },
      { id: 'c4-sentido', texto: 'Cada conectivo diz a relação certa: causa, contraste, soma, conclusão.', treino: 'Troque um conectivo de cada vez e veja se o sentido continua o que você queria.' },
      { id: 'c4-retomada', texto: 'Retomei ideias com pronomes e sinônimos, sem repetir a mesma palavra.', treino: 'Marque as palavras repetidas e troque metade por pronome ou sinônimo.' },
      { id: 'c4-variedade', texto: 'Variei os conectivos, sem pôr nenhum só para enfeitar.', treino: 'Use no máximo uma vez cada conectivo de abertura.' },
    ],
    niveis: ['Tudo bem ligado, com recursos variados.', 'Bem ligado, com poucos tropeços.', 'Ligação mediana, com poucos recursos.', 'Muitos tropeços, e sempre os mesmos recursos.', 'Quase nada está ligado.', 'As frases não se ligam.'],
  },
  {
    numero: 'V',
    nome: 'Proposta de intervenção',
    curto: 'Proposta',
    oque: 'Uma ação concreta para o problema que você discutiu: quem faz, o quê, como, para quê e um detalhe.',
    pagina: 35,
    lente: 'final',
    destaque: 'Com um traço ao lado, o último parágrafo, onde a proposta costuma ficar.',
    nada: 'Não há texto para marcar.',
    perguntas: [
      { id: 'c5-acao', texto: 'Diz o que deve ser feito, em vez de só dizer que falta algo.', treino: 'Escreva a ação com um verbo: criar, ampliar, fiscalizar.' },
      { id: 'c5-agente', texto: 'Diz quem vai fazer.', treino: 'Dê nome a quem age: um ministério, a escola, a família, a mídia.' },
      { id: 'c5-meio', texto: 'Diz como vai ser feito.', treino: 'Complete a ação com “por meio de”.' },
      { id: 'c5-efeito', texto: 'Diz para que serve.', treino: 'Feche com “a fim de” e o efeito que você espera.' },
      { id: 'c5-detalhe', texto: 'Tem um detalhe a mais sobre uma dessas partes.', treino: 'Explique melhor uma das partes, com um exemplo ou uma condição.' },
      { id: 'c5-direitos', texto: 'A proposta defende violência, tortura ou ódio contra um grupo.', treino: 'Reescreva a proposta respeitando os direitos humanos.', contra: true },
    ],
    niveis: ['Proposta completa e detalhada, ligada ao que você discutiu.', 'Boa proposta, ligada ao que você discutiu.', 'Proposta mediana, ligada ao que você discutiu.', 'Proposta incompleta, ou solta do resto do texto.', 'Proposta vaga, ou só sobre o assunto geral.', 'Não tem proposta, ou ela é de outro assunto.'],
  },
];

/** Kept with what the student ticked: the full grade of this competency, from 0 to 4, was already asked about. */
export const certeza = (i: number) => `c${i + 1}-certeza`;

/** Reasons for a zero in the whole essay (p. 7 to 9). The lines are counted here; the rest only the student can tell. */
export const ZEROS = [
  { id: 'z-linhas', texto: 'Tem 7 linhas escritas ou menos. Em Braille, 10.' },
  { id: 'z-fuga', texto: 'Não fala do tema, nem do assunto mais geral dele.' },
  { id: 'z-tipo', texto: 'É uma história, um poema ou um relato, e não a defesa de uma opinião.' },
  { id: 'z-solta', texto: 'Tem um trecho de propósito fora do tema: recado, oração, letra de música.' },
  { id: 'z-nome', texto: 'Tem nome, assinatura ou outra forma de saber quem escreveu.' },
  { id: 'z-desenho', texto: 'Tem desenho, xingamento ou outro sinal de que quis anular.' },
  { id: 'z-lingua', texto: 'A maior parte está em outra língua.' },
  { id: 'z-letra', texto: 'Quem lê não entende a letra.' },
] as const;
