import type { DO_NAVEGADOR } from '../uso';

/** Says to the server that one more was opened, with nothing about who. If it does not arrive, nobody is bothered. */
export const contarAberta = (o: (typeof DO_NAVEGADOR)[number]) =>
  void fetch('/api/uso', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ o }), keepalive: true, credentials: 'omit' }).catch(() => undefined);

/** Essays counted in this tab. */
const KEY = 'qm.uso.redacao';
/** Once for each essay, even when its sheet opens again. */
export function contarRedacao(id: string) {
  try {
    if (sessionStorage.getItem(KEY) === id) return;
    sessionStorage.setItem(KEY, id);
    contarAberta('redacoes');
  } catch {
    // Storage blocked: better not counted than counted twice.
  }
}
