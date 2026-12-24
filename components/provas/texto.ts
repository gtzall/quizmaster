/** "14, 22 e 31" */
export const lista = (n: (number | string)[]) => (n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} e ${n.at(-1)}`);
export const vezes = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
