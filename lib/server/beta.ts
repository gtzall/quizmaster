import { sameSecret } from './crypto';

/**
 * The closed test. With QM_BETA_CODES set, creating an account asks for one of these codes; without it, the site is
 * open. Studying never asks for one. A code serves many people and ends when it leaves the list.
 */
/** Shorter than this is easy to guess, so it does not count as a code. */
const MINIMO = 8;
const MAXIMO = 100;
/** Typed by hand on a phone: capitals, spaces and hyphens make no difference. */
const limpo = (c: string) => c.normalize('NFKC').toLowerCase().replace(/[\s-]/g, '');
const codigos = () => (process.env.QM_BETA_CODES ?? '').split(',').map(limpo).filter(c => c.length >= MINIMO).slice(0, MAXIMO);

/** Set, even if with no good code in it, is closed: a mistake in the list must not open the door. */
export const betaFechado = () => !!process.env.QM_BETA_CODES?.trim();

/** Goes through the whole list whatever it finds, so the time taken says nothing. */
export function conviteVale(dado: string): boolean {
  const d = limpo(dado);
  return codigos().reduce((vale, c) => sameSecret(c, d) || vale, false);
}
