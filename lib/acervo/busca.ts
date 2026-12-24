import { bancaDe } from './bancas';
import type { Ficha } from './folha';

/** What people call the subjects inside each part of an exam. */
const DENTRO: [RegExp, string][] = [
  [/linguagens/i, 'Português Literatura Inglês Espanhol Artes'],
  [/humanas/i, 'História Geografia Filosofia Sociologia'],
  [/natureza|naturais/i, 'Física Química Biologia'],
];
/** Boards that mix the subjects have no parts, and cover all of these. */
const TUDO = 'Português Matemática Física Química Biologia História Geografia Inglês';
const ORDEM = ['', 'primeiro primeira', 'segundo segunda', 'terceiro terceira'];

/** Everything someone could type to find an exam. */
export function textoDeBusca(p: Ficha): string {
  const b = bancaDe(p.banca)!;
  const partes = p.blocos.map(b => b.nome).join(' ') || (p.nome.includes('Português') ? '' : TUDO);
  const numeros = [...p.nome.matchAll(/([1-3])[ºª]/g)].map(m => ORDEM[Number(m[1])]).join(' ');
  return [b.nome, b.inteiro, p.ano, p.nome, p.aplicacao ?? '', partes, ...DENTRO.filter(([r]) => r.test(partes)).map(([, m]) => m), numeros].join(' , ');
}
