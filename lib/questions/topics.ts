import type { EnemArea } from './types';

/** What a question talks about. The words that find each topic are in topicOf.ts. */
export interface Topic {
  id: string;
  label: string;
  area: EnemArea;
}

export const TOPICS: readonly Topic[] = [
  { id: 'probabilidade', area: 'matematica', label: 'Probabilidade' },
  { id: 'contagem', area: 'matematica', label: 'Contagem e combinações' },
  { id: 'estatistica', area: 'matematica', label: 'Média, mediana e moda' },
  { id: 'escala', area: 'matematica', label: 'Escala e mapas' },
  { id: 'espacial', area: 'matematica', label: 'Volume e sólidos' },
  { id: 'plana', area: 'matematica', label: 'Área e perímetro' },
  { id: 'funcoes', area: 'matematica', label: 'Funções e gráficos' },
  { id: 'porcentagem', area: 'matematica', label: 'Porcentagem' },
  { id: 'proporcao', area: 'matematica', label: 'Razão e proporção' },

  { id: 'genetica', area: 'ciencias-natureza', label: 'Genética e DNA' },
  { id: 'ecologia', area: 'ciencias-natureza', label: 'Ecologia' },
  { id: 'ambiente', area: 'ciencias-natureza', label: 'Poluição e clima' },
  { id: 'saude', area: 'ciencias-natureza', label: 'Doenças e corpo humano' },
  { id: 'eletricidade', area: 'ciencias-natureza', label: 'Eletricidade' },
  { id: 'ondas', area: 'ciencias-natureza', label: 'Ondas, som e luz' },
  { id: 'calor', area: 'ciencias-natureza', label: 'Calor e energia' },
  { id: 'mecanica', area: 'ciencias-natureza', label: 'Força e movimento' },
  { id: 'organica', area: 'ciencias-natureza', label: 'Química orgânica' },
  { id: 'solucoes', area: 'ciencias-natureza', label: 'Reações e soluções' },

  { id: 'filosofia', area: 'ciencias-humanas', label: 'Filosofia' },
  { id: 'escravidao', area: 'ciencias-humanas', label: 'Escravidão e abolição' },
  { id: 'colonia', area: 'ciencias-humanas', label: 'Brasil Colônia' },
  { id: 'imperio', area: 'ciencias-humanas', label: 'Brasil Império' },
  { id: 'ditadura', area: 'ciencias-humanas', label: 'Ditadura militar' },
  { id: 'vargas', area: 'ciencias-humanas', label: 'Era Vargas e República' },
  { id: 'guerras', area: 'ciencias-humanas', label: 'Guerras e século XX' },
  { id: 'cidades', area: 'ciencias-humanas', label: 'Cidades e urbanização' },
  { id: 'campo', area: 'ciencias-humanas', label: 'Campo e agricultura' },
  { id: 'natureza', area: 'ciencias-humanas', label: 'Clima, relevo e água' },
  { id: 'globalizacao', area: 'ciencias-humanas', label: 'Globalização e economia' },
  { id: 'cidadania', area: 'ciencias-humanas', label: 'Direitos e cidadania' },

  { id: 'variacao', area: 'linguagens', label: 'Variação linguística' },
  { id: 'figuras', area: 'linguagens', label: 'Figuras de linguagem' },
  { id: 'publicidade', area: 'linguagens', label: 'Publicidade e campanhas' },
  { id: 'midia', area: 'linguagens', label: 'Internet e tecnologia' },
  { id: 'corpo', area: 'linguagens', label: 'Corpo, esporte e dança' },
  { id: 'artes', area: 'linguagens', label: 'Artes visuais e música' },
  { id: 'poesia', area: 'linguagens', label: 'Poesia' },
  { id: 'prosa', area: 'linguagens', label: 'Romance, conto e crônica' },
  { id: 'argumentacao', area: 'linguagens', label: 'Argumentação' },
];

export const topicById = (id: string | undefined) => TOPICS.find(t => t.id === id);
