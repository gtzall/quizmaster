/** A study plan that is going on: which goal, in how many weeks, and the day it began. */
export interface Plano {
  meta: string;
  semanas: string;
  desde: string;
}
/** What is kept of it. Null is a plan that was stopped: it stays on record, or an old copy would bring it back. */
export interface PlanoGuardado {
  plano: Plano | null;
  em: string;
}
/** A plan kept before the time of the change was: older than any other. */
export const SEM_HORA = '1970-01-01T00:00:00.000Z';

export const mesmoPlano = (a: Plano | null, b: Plano | null) => a === b || (!!a && !!b && a.meta === b.meta && a.semanas === b.semanas && a.desde === b.desde);

/**
 * There is one plan for each person, so two of them cannot be added up like favourites. The one changed last stays,
 * and in a tie the one of the account does. The other is never thrown away in silence: the page offers it back.
 */
export const qualFica = (daConta: PlanoGuardado | null, chegou: PlanoGuardado): PlanoGuardado => (daConta && daConta.em >= chegou.em ? daConta : chegou);
