/** Nicknames are the only text one person can show another, so they are short and filtered. */

export const NICK_MIN = 3;
export const NICK_MAX = 16;
// Checked without accents. Small capitals, ø and the like are out: they look like
// other letters and would slip through the filter and the uniqueness key.
const SHAPE = /^[a-z][a-z\d]*(?: [a-z\d]+){0,2}$/i;

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '9': 'g' };

/** Same key for "Ana", "ANA", "Âna" and "a na": used for uniqueness. */
export const nickKey = (nick: string) => nick.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '');

const plain = (nick: string) =>
  nickKey(nick)
    .replace(/[01345789]/g, d => LEET[d])
    .replace(/(.)\1+/g, '$1');

// Compared after `plain`, so without accents, digits or doubled letters.
const ANYWHERE = [
  'caralh', 'porna', 'porno', 'putinh', 'putari', 'buceta', 'bucet', 'xoxota', 'xereca', 'piroca', 'punhet', 'boquet', 'fod', 'foder', 'arombad', 'cuzao', 'cuzin', 'boiola', 'sapatao',
  'traveco', 'bicha', 'macaco', 'crioul', 'nazi', 'hitler', 'estupr', 'pedofil', 'suicid', 'matar', 'merda', 'bosta', 'vagabund', 'piranh', 'vadia', 'otari', 'retardad', 'mongol', 'fuck', 'niger', 'nigga', 
  'sexo', 'sexy', 'penis', 'vagin', 'tesao', 'gostosa', 'cocain', 'maconh', 'whats', 'zapzap', 'instagram', 'telegram', 'discord', 'tiktok', 'http', 'www', 'pontocom',
].map(w => w.replace(/ /g, '').replace(/(.)\1+/g, '$1'));
// Too short to look for inside other words ("cu" is in "escuro").
const WHOLE = ['cu', 'cus', 'pau', 'pica', 'puta', 'putas', 'puto', 'viado', 'viadinho', 'ku', 'fdp', 'pqp', 'vsf', 'vtnc', 'tnc', 'krl', 'crl', 'rola', 'kct', 'xota', 'rape'];
const RESERVED = ['admin', 'administrador', 'moderador', 'moderacao', 'quizmaster', 'suporte', 'oficial', 'professor', 'professora', 'inep', 'enem', 'rabisco', 'grafite', 'nanquim', 'tilt', 'chip', 'tita', 'robo', 'voce', 'convidado'].map(w => w.replace(/(.)\1+/g, '$1'));

/** Returns what is wrong, in words for the form, or null when it is fine. */
export function nickProblem(raw: string, account?: { name: string; email: string }): string | null {
  const nick = raw.trim();
  if (nick.length < NICK_MIN || nick.length > NICK_MAX) return `Use de ${NICK_MIN} a ${NICK_MAX} caracteres.`;
  if (!SHAPE.test(nick.normalize('NFD').replace(/\p{M}/gu, ''))) return 'Use só letras e números, começando por uma letra. Até três palavras.';
  if ((nick.match(/\d/g) ?? []).length > 3) return 'No máximo três números. Telefone e data de nascimento não entram aqui.';
  const p = plain(nick);
  const words = nick.split(' ').map(plain);
  if (RESERVED.some(w => p === w || words.includes(w))) return 'Esse nome é do site. Escolha outro.';
  if (ANYWHERE.some(w => p.includes(w)) || WHOLE.some(w => p === w || words.includes(w))) return 'Esse apelido não dá. Escolha outro.';
  if (account) {
    const full = nickKey(account.name);
    const parts = account.name.trim().split(/\s+/).map(nickKey);
    // The first name alone is fine; first and last together tell who the student is.
    if (parts.length > 1 && (nickKey(nick) === full || (parts.includes(nickKey(nick.split(' ')[0])) && nick.split(' ').slice(1).some(w => parts.includes(nickKey(w))))))
      return 'Esse é o seu nome completo. No ranking, use um apelido.';
    if (nickKey(nick) === nickKey(account.email.split('@')[0]) && nickKey(nick) !== parts[0]) return 'Esse é o começo do seu e-mail. Escolha outro.';
  }
  return null;
}

const NOUNS = ['Coruja', 'Foguete', 'Trovão', 'Onda', 'Cacto', 'Cometa', 'Pipa', 'Tubarão', 'Raio', 'Lontra'];
const TRAITS = ['Veloz', 'Sereno', 'Curioso', 'Noturno', 'Teimoso', 'Discreto', 'Valente', 'Pontual', 'Risonho', 'Afiado'];
/** For whoever has no idea, and so nobody needs to type anything about themselves. */
export function suggestNick(rng: () => number = Math.random): string {
  for (;;) {
    const s = `${NOUNS[Math.floor(rng() * NOUNS.length)]} ${TRAITS[Math.floor(rng() * TRAITS.length)]}`;
    const n = `${s} ${Math.floor(rng() * 90) + 10}`;
    if (n.length <= NICK_MAX) return n;
    if (s.length <= NICK_MAX) return s;
  }
}
