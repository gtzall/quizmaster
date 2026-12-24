import type { CharacterId } from '@/components/cast/types';
import type { BancaId } from './tipos';

export interface Banca {
  id: BancaId;
  nome: string;
  inteiro: string;
  /** Lends the board one of our colours. Never the board's logo. */
  quem: CharacterId;
  para: string;
  quando: string | null;
  perfil: string;
  /** Where `para` and `quando` were read. */
  fonte: string;
  conferidoEm: string;
}

const HOJE = '2026-12-23';

/** What each board is, from its own pages. Without an official line for something, the field stays empty. */
export const INFO: Banca[] = [
  { id: 'enem', nome: 'ENEM', inteiro: 'Exame Nacional do Ensino Médio', quem: 'skatista', para: 'Quem terminou ou está terminando o ensino médio. Antes disso dá para fazer como treineiro.', quando: 'Todo ano, em dois dias.', perfil: 'Textos longos, situações do dia a dia e as quatro áreas com o mesmo peso em questões.', fonte: 'https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem', conferidoEm: HOJE },
  { id: 'provao', nome: 'Provão Paulista', inteiro: 'Provão Paulista Seriado', quem: 'nerd', para: 'Estudantes da 1ª, da 2ª e da 3ª série do ensino médio em escola pública.', quando: 'Todo ano. Em 2026 as provas da 1ª e da 2ª série foram de 10 a 13 de novembro.', perfil: 'Uma prova por série, em dois dias. Português e Matemática têm 18 questões cada.', fonte: 'https://provaopaulistaseriado.vunesp.com.br/', conferidoEm: HOJE },
  { id: 'ita', nome: 'ITA', inteiro: 'Instituto Tecnológico de Aeronáutica', quem: 'bruxa', para: 'Quem quer cursar engenharia no ITA.', quando: null, perfil: 'Aprofundamento em exatas: Matemática, Física e Química bem além do que o ENEM pede.', fonte: 'https://www.vestibular.ita.br/provas.htm', conferidoEm: HOJE },
  { id: 'fuvest', nome: 'Fuvest', inteiro: 'Vestibular da USP', quem: 'estilosa', para: 'Quem quer entrar na USP.', quando: 'Aqui está a 1ª fase, que vem antes da prova escrita.', perfil: 'Conhecimentos gerais, com as matérias misturadas ao longo da prova.', fonte: 'https://www.fuvest.br/acervo-vestibular-2026', conferidoEm: HOJE },
  { id: 'unicamp', nome: 'Unicamp', inteiro: 'Vestibular Unicamp', quem: 'gotica', para: 'Quem quer entrar na Unicamp. Todo candidato passa pela 1ª fase.', quando: 'A 1ª fase para entrar em 2027 foi em 18 de outubro de 2026.', perfil: 'Conhecimentos gerais, com quatro alternativas por questão.', fonte: 'https://www.comvest.unicamp.br/wp-content/uploads/2026/07/VU2027-Manual-do-Ingresso.pdf', conferidoEm: HOJE },
  { id: 'ime', nome: 'IME', inteiro: 'Instituto Militar de Engenharia', quem: 'caramelo', para: 'Quem quer cursar engenharia no IME.', quando: null, perfil: 'Aprofundamento em exatas na prova objetiva. Português e Inglês têm um dia só deles.', fonte: 'https://www.ime.eb.mil.br/vestibular-e-concursos/cfg-ensino-medio/provas-anteriores-cfg', conferidoEm: HOJE },
  { id: 'uerj', nome: 'UERJ', inteiro: 'Vestibular Estadual do Rio de Janeiro', quem: 'descolado', para: 'Quem quer entrar na UERJ.', quando: 'Dois exames de qualificação por edição, e depois o exame discursivo.', perfil: 'Sessenta questões com quatro alternativas, e uma língua estrangeira à sua escolha.', fonte: 'https://www.vestibular.uerj.br/', conferidoEm: HOJE },
  { id: 'encceja', nome: 'ENCCEJA', inteiro: 'Exame Nacional para Certificação de Competências de Jovens e Adultos', quem: 'pombo', para: 'Quem não terminou a escola na idade certa e quer o certificado: do fundamental a partir dos 15 anos, do médio a partir dos 18.', quando: null, perfil: 'Quatro provas por nível, cada uma com trinta questões de quatro alternativas.', fonte: 'https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/encceja', conferidoEm: HOJE },
];

export const bancaDe = (id: string) => INFO.find(b => b.id === id);
