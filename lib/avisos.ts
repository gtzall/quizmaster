/** What a student can say about a question or an official exam, and where they were. Shared by the page and the server. */

export const MOTIVOS = {
  questao: {
    gabarito: 'A resposta certa parece errada',
    texto: 'Falta texto ou imagem',
    explicacao: 'A explicação está errada ou confusa',
    outro: 'Outra coisa',
  },
  prova: {
    gabarito: 'O gabarito parece errado',
    link: 'O caderno não abre',
    tempo: 'O tempo da prova está errado',
    outro: 'Outra coisa',
  },
} as const;
export type Alvo = keyof typeof MOTIVOS;
export type Motivo = 'gabarito' | 'texto' | 'explicacao' | 'link' | 'tempo' | 'outro';

export const ONDES = { treino: 'treino', nivel: 'treino por nível', estudo: 'modo estudo', revisao: 'revisão', favoritas: 'favoritas', duelo: 'duelo', desafio: 'desafio', quiz: 'quiz', resultado: 'resultado', prova: 'página da prova', cartao: 'cartão-resposta' } as const;
export type Onde = keyof typeof ONDES;
/** The place in the site, from the name a round has in this browser. */
export const ondeDaRodada = (slot: string): Onde => (Object.hasOwn(ONDES, slot) ? (slot as Onde) : slot.startsWith('quiz-') ? 'quiz' : slot.startsWith('desafio') ? 'desafio' : 'treino');

export const MAX_AVISO = 300;
/** Questions that can be found again by their number. General knowledge comes from another site and changes each time. */
export const QUESTAO = /^(enem-\d{4}-\d{1,3}(-ingles)?|local-\d{1,3}|user-[A-Za-z0-9_-]{16}-\d{1,2})$/;
export const podeAvisar = (id: string) => QUESTAO.test(id);

/** Which build the person was using: an old tab can show something already fixed. */
export const VERSAO = process.env.NEXT_PUBLIC_VERSAO ?? 'local';

/** An e-mail or a phone number written in the text is taken out before anything is kept. */
export const semContato = (t: string) =>
  t
    .replace(/[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}/gi, '[e-mail apagado]')
    .replace(/(?:\+?55[\s.-]?)?\(?\b\d{2}\)?[\s.-]?9[\s.-]?\d{4}[\s.-]?\d{4}\b/g, '[telefone apagado]');
