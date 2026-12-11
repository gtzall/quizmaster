import { AREA_LABEL, LETTERS, type EnemArea, type Question } from './types';

type Seed = [area: EnemArea, prompt: string, options: string[], correct: number, explanation: string];

// Small offline set written for QuizMaster. Used when the APIs are unreachable.
const SEEDS: Seed[] = [
  ['matematica', 'Um produto de R$ 80,00 recebe um desconto de 15%. Qual é o novo preço?', ['R$ 65,00', 'R$ 68,00', 'R$ 70,00', 'R$ 72,00', 'R$ 75,00'], 1, '15% de 80 é 12, e 80 menos 12 dá 68.'],
  ['matematica', 'Qual é a média aritmética de 4, 7, 9 e 12?', ['7', '7,5', '8', '8,5', '9'], 2, 'A soma é 32. Dividindo por 4 valores, a média é 8.'],
  ['matematica', 'Uma caixa-d’água em forma de cubo tem aresta de 2 m. Qual é o volume dela em litros?', ['800 L', '2.000 L', '4.000 L', '6.000 L', '8.000 L'], 4, 'O volume é 2 x 2 x 2 = 8 m³, e cada metro cúbico tem 1.000 litros.'],
  ['matematica', 'Ao lançar uma moeda honesta duas vezes, qual a probabilidade de sair cara nas duas?', ['1/2', '1/3', '1/4', '1/6', '1/8'], 2, 'Os lançamentos são independentes: 1/2 vezes 1/2 dá 1/4.'],
  ['matematica', 'Um mapa usa a escala 1:100.000. Quantos quilômetros reais correspondem a 3 cm no mapa?', ['0,3 km', '3 km', '30 km', '300 km', '3.000 km'], 1, '3 cm vezes 100.000 dá 300.000 cm, que são 3 km.'],
  ['ciencias-natureza', 'Qual organela é responsável pela respiração celular nas células eucariontes?', ['Ribossomo', 'Complexo golgiense', 'Mitocôndria', 'Lisossomo', 'Vacúolo'], 2, 'A mitocôndria realiza a respiração celular aeróbica e produz a maior parte do ATP.'],
  ['ciencias-natureza', 'Um carro percorre 150 km em 2 horas. Qual é a velocidade média?', ['50 km/h', '60 km/h', '75 km/h', '90 km/h', '300 km/h'], 2, 'Velocidade média é distância dividida pelo tempo: 150 / 2 = 75 km/h.'],
  ['ciencias-natureza', 'O pH de uma solução é 3. Essa solução é', ['básica', 'neutra', 'ácida', 'alcalina e neutra', 'impossível de classificar'], 2, 'Em 25 °C, pH menor que 7 indica solução ácida.'],
  ['ciencias-natureza', 'Qual gás as plantas absorvem do ar para fazer fotossíntese?', ['Oxigênio', 'Nitrogênio', 'Gás carbônico', 'Hidrogênio', 'Metano'], 2, 'Na fotossíntese, o CO₂ e a água viram glicose, liberando oxigênio.'],
  ['ciencias-natureza', 'Em uma cadeia alimentar, os organismos que produzem a própria energia a partir da luz são os', ['decompositores', 'produtores', 'consumidores primários', 'consumidores secundários', 'parasitas'], 1, 'Produtores, como plantas e algas, são autótrofos fotossintetizantes.'],
  ['ciencias-humanas', 'A Lei Áurea, que aboliu a escravidão no Brasil, foi assinada em', ['1822', '1850', '1871', '1888', '1889'], 3, 'A princesa Isabel assinou a Lei Áurea em 13 de maio de 1888.'],
  ['ciencias-humanas', 'O bioma brasileiro conhecido pela vegetação adaptada à seca e pela caatinga arbustiva predomina na região', ['Norte', 'Nordeste', 'Sul', 'Sudeste', 'Centro-Oeste'], 1, 'A Caatinga é o bioma típico do semiárido nordestino.'],
  ['ciencias-humanas', 'A Revolução Industrial começou no século XVIII em qual país?', ['França', 'Alemanha', 'Inglaterra', 'Estados Unidos', 'Itália'], 2, 'A Inglaterra reunia capital, carvão, ferro e mão de obra disponível.'],
  ['ciencias-humanas', 'A Constituição brasileira em vigor, chamada de Constituição Cidadã, é de', ['1946', '1967', '1979', '1985', '1988'], 4, 'Foi promulgada em 5 de outubro de 1988, após o fim da ditadura militar.'],
  ['ciencias-humanas', 'O filósofo que escreveu "Penso, logo existo" foi', ['Platão', 'René Descartes', 'Immanuel Kant', 'Karl Marx', 'Jean-Paul Sartre'], 1, 'A frase está no Discurso do Método, de Descartes (1637).'],
  ['linguagens', 'Em "Ela saiu cedo, porém chegou atrasada", a palavra "porém" indica', ['adição', 'explicação', 'oposição', 'conclusão', 'alternância'], 2, '"Porém" é conjunção adversativa: liga ideias que se opõem.'],
  ['linguagens', 'Qual obra é de Machado de Assis?', ['Vidas Secas', 'Dom Casmurro', 'O Cortiço', 'Iracema', 'Macunaíma'], 1, 'Dom Casmurro (1899) é de Machado. Vidas Secas é de Graciliano Ramos.'],
  ['linguagens', 'A figura de linguagem em "Aquele jogador é uma muralha" é a', ['metáfora', 'hipérbole', 'ironia', 'onomatopeia', 'antítese'], 0, 'É uma comparação implícita, sem conectivo: metáfora.'],
  ['linguagens', 'Em inglês, "I have been studying for two hours" expressa uma ação que', ['terminou ontem', 'vai começar', 'começou no passado e continua', 'nunca aconteceu', 'acontece todo dia'], 2, 'O present perfect continuous indica ação iniciada no passado que segue até agora.'],
  ['linguagens', 'Um texto cuja função principal é convencer o leitor de uma ideia é do tipo', ['narrativo', 'descritivo', 'injuntivo', 'dissertativo-argumentativo', 'expositivo'], 3, 'É o tipo cobrado na redação do ENEM: defende uma tese com argumentos.'],
];

export const LOCAL_QUESTIONS: Question[] = SEEDS.map(([area, prompt, options, correct, explanation], i) => ({
  id: `local-${i + 1}`,
  source: 'local',
  sourceLabel: `Banco do QuizMaster, ${AREA_LABEL[area]}`,
  year: null,
  area,
  lang: 'pt',
  context: '',
  prompt,
  alternatives: options.map((text, j) => ({ letter: LETTERS[j], text, image: null })),
  correct,
  explanation,
}));
