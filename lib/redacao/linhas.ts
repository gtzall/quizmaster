/** The official answer sheet for the essay has 30 lines, and up to 7 handwritten ones is a zero (Cartilha 2026, p. 7). */
export const MAX_LINHAS = 30;
export const POUCAS_LINHAS = 7;

/**
 * Characters in one handwritten line. INEP publishes no such number. Six of the ten essays printed in the
 * Cartilha 2026 have more than 2.900 characters and had to fit in 30 lines, so small handwriting passes 97 a line.
 * The other two are ours, and the student can measure their own.
 */
export const LETRAS = [
  { id: 'grande', nome: 'Grande', cabe: 65 },
  { id: 'media', nome: 'Média', cabe: 80 },
  { id: 'pequena', nome: 'Pequena', cabe: 97 },
] as const;
export const LETRA = 80;
export const CABE = { min: 30, max: 140 };
/** What a new paragraph leaves blank at the start. */
const RECUO = 5;

/** The typed text as it would fall on the sheet, whole words only. Empty lines are not lines written. */
export function linhasDe(texto: string, cabe = LETRA): string[] {
  const out: string[] = [];
  for (const p of texto.split('\n')) {
    const palavras = p.split(/\s+/).filter(Boolean);
    if (!palavras.length) continue;
    let linha = ' '.repeat(RECUO - 1);
    for (let w of palavras) {
      if (linha.trim() && linha.length + 1 + w.length > cabe) {
        out.push(linha);
        linha = '';
      }
      // Something longer than the line goes on in the next one.
      for (; w.length > cabe; w = w.slice(cabe)) out.push(w.slice(0, cabe));
      linha += (linha ? ' ' : '') + w;
    }
    out.push(linha);
  }
  return out;
}
