/** What is counted, by day, for the whole site. Only totals exist: there is no field for who. */
export const MEDIDAS = {
  rodadas: { nome: 'Rodadas começadas', diz: 'Treino, estudo, prova por área, revisão, favoritas, duelo e desafio. Quiz feito por aluno não entra.' },
  terminadas: { nome: 'Rodadas terminadas', diz: 'As que chegaram ao resultado com alguma resposta.' },
  provas: { nome: 'Provas oficiais abertas', diz: 'Cartões-resposta começados. Refazer só as erradas não entra.' },
  entregues: { nome: 'Provas oficiais entregues', diz: 'Cartões corrigidos pela primeira vez.' },
  redacoes: { nome: 'Redações começadas', diz: 'Folhas abertas, com ou sem conta. O texto não passa por aqui.' },
  contas: { nome: 'Contas criadas', diz: 'Cadastros feitos no dia.' },
  ativas: { nome: 'Contas que estudaram', diz: 'Contas que terminaram ao menos uma rodada no dia. Quem estuda sem conta não aparece neste número.' },
  voltaram: { nome: 'Voltaram no dia seguinte', diz: 'Das contas que estudaram no dia, quantas também tinham estudado no dia anterior. Sem conta, não dá para saber sem identificar a pessoa, então não medimos.' },
} as const;
export type Medida = keyof typeof MEDIDAS;
export const AS_MEDIDAS = Object.keys(MEDIDAS) as Medida[];

/** The two things only the browser knows. */
export const DO_NAVEGADOR = ['provas', 'redacoes'] as const;

export type Dia = { dia: string } & ({ medido: false } | ({ medido: true } & Record<Medida, number>));
