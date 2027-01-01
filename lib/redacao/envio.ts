/**
 * When an essay being written goes to the account. The browser keeps every key, so this copy is for
 * the other device and for the day this one is lost. Leaving the page, pausing the clock and
 * handing in send it at once, whatever is said here.
 */
export const OLHAR_MS = 20_000;
/** Without a key for this long, the person stopped: they may go on somewhere else. */
const PAROU_MS = 30_000;
/** At least this between two copies, even with many stops. */
const ENTRE_MS = 3 * 60_000;
/** At most this behind, for who writes without stopping. */
const SEGUIDO_MS = 5 * 60_000;
/** Time that goes by without a word is worth a copy of its own only from here on. */
export const SO_TEMPO_MS = 5 * 60_000;

export interface Espera {
  /** When the text last changed. */
  mexida: number;
  /** When the account was last up to date with this page. */
  emDia: number;
  /** The account has it already, in some version. */
  naConta: boolean;
  /** The last try did not arrive. */
  falhou: boolean;
}

/** For an essay with something the account does not have. Asked every OLHAR_MS. */
export const horaDeMandar = ({ mexida, emDia, naConta, falhou }: Espera, agora: number) =>
  falhou || !naConta || agora - emDia >= SEGUIDO_MS || (agora - emDia >= ENTRE_MS && agora - mexida >= PAROU_MS);
