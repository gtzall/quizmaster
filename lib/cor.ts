/** The four booklet colours. Plain module: the root layout needs it on the server. */
export const CORES = ['amarelo', 'azul', 'cinza', 'verde'] as const;
export type Cor = (typeof CORES)[number];
export const COR_LABEL: Record<Cor, string> = { amarelo: 'Amarelo', azul: 'Azul', cinza: 'Cinza', verde: 'Verde' };
export const COR_KEY = 'qm.cor';

/** Runs in <head> before the first paint, so a saved colour never flashes yellow. */
export const COR_SCRIPT = `try{var c=localStorage.getItem('${COR_KEY}');if(${JSON.stringify(CORES)}.indexOf(c)>=0)document.documentElement.dataset.cor=c}catch(e){}`;
