/** What the contact page is for. Shared by the page and the server. */
export const ASSUNTOS = { sugestao: 'Sugestão', problema: 'Problema no site', privacidade: 'Meus dados' } as const;
export type Assunto = keyof typeof ASSUNTOS;
export const ehAssunto = (v: unknown): v is Assunto => typeof v === 'string' && Object.hasOwn(ASSUNTOS, v);
export const MAX_RECADO = 1000;
/** Days an e-mail left for the answer is kept at most. It goes before that when the message is solved. */
export const DIAS_CONTATO = 30;
/** Days a message stays, and after it was solved. */
export const DIAS_RECADO = 180;
export const DIAS_RECADO_RESOLVIDO = 30;
/** Only the part of the site: the rest of an address can hold the code of a class or of a challenge. */
export const parteDoSite = (path: string) => /^\/[a-z-]{0,30}/.exec(path)?.[0] ?? '/';
