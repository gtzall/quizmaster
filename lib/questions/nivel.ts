export const NIVEIS = ['facil', 'media', 'dificil', 'muito-dificil'] as const;
export type Nivel = (typeof NIVEIS)[number];
export const NOME_NIVEL: Record<Nivel, string> = { facil: 'Fácil', media: 'Média', dificil: 'Difícil', 'muito-dificil': 'Muito difícil' };
export const isNivel = (v: string | null): v is Nivel => !!v && (NIVEIS as readonly string[]).includes(v);

/** Where the next block of ten goes: seven right climbs, three or fewer comes down. */
export function proximoNivel(atual: Nivel, certas: number, total: number): Nivel {
  const i = NIVEIS.indexOf(atual);
  const passo = certas >= total * 0.7 ? 1 : certas <= total * 0.3 ? -1 : 0;
  return NIVEIS[Math.min(NIVEIS.length - 1, Math.max(0, i + passo))];
}
