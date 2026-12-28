/** Words that open lists of leaked passwords, in Portuguese and English, plus what people here would think of first. */
const COMUNS = new Set(
  (
    'senha minhasenha senhasenha senhaforte novasenha mudar mudarsenha trocar password passw pass admin administrador administrator root user usuario teste testeteste test login acesso entrar bemvindo welcome ' +
    'qwerty qwertyuiop qwert asdf asdfgh asdfghjkl zxcvbn zxcvbnm qazwsx qazwsxedc abc abcd abcde abcdef abcdefg abcdefgh ' +
    'iloveyou teamo euteamo amor meuamor amorzinho princesa princess sunshine dragon monkey master letmein football futebol baseball superman batman pokemon naruto minecraft roblox freefire ' +
    'brasil brazil flamengo corinthians palmeiras saopaulo santos gremio vasco cruzeiro internacional botafogo fluminense atletico ' +
    'deus jesus jesuscristo deusefiel familia felicidade saudade estrela borboleta chocolate ' +
    'enem fuvest unicamp vestibular escola estudar estudante medicina quizmaster quiz espia'
  ).split(' ')
);

const letras = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', '!': 'i' };
/** What is left when the usual number or sign at the ends is taken off. */
const miolo = (s: string) => s.replace(/^[^a-z]+|[^a-z]+$/g, '');

/** Why a password falls to the first guesses, or null. `sobre`: the name, e-mail or user name of the person. */
export function senhaFraca(senha: string, sobre: readonly string[] = []): string | null {
  const s = letras(senha);
  if (/^\d+$/.test(s) && s.length < 12) return 'só com números é fácil de adivinhar. Misture palavras';
  if (new Set(s).size < 5) return 'repete demais os mesmos caracteres';
  // The number at the end may start with a digit that stands for a letter, as in s3nh4123, so every cut is tried.
  const fim = s.match(/[^a-z]*$/)![0].length;
  const formas = Array.from({ length: fim + 1 }, (_, i) => miolo(s.slice(0, s.length - i).replace(/[013457@$!]/g, c => LEET[c])));
  if ([miolo(s), ...formas].some(f => COMUNS.has(f))) return 'está entre as mais usadas. Junte três palavras que só você juntaria';
  const partes = sobre.flatMap(x => letras(x).split('@')[0].split(/[^a-z0-9]+/).concat(letras(x), letras(x).split('@')[0].replace(/[^a-z0-9]/g, ''))).filter(p => p.length > 2);
  const nua = miolo(s).replace(/[^a-z0-9]/g, '');
  if (partes.some(p => p === s || miolo(p) === nua)) return 'é parecida demais com o seu nome ou e-mail';
  return null;
}
