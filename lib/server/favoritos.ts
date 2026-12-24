import { somar, type Favorito } from '../favoritos';
import { getJSON, updateJSON } from './store';

type Guardado = { favoritos: Favorito[] };
export const chaveDosFavoritos = (uid: string) => `favoritos/${uid}.json`;
export const favoritosDe = async (uid: string) => (await getJSON<Guardado>(chaveDosFavoritos(uid)))?.favoritos ?? [];
export const mudarFavoritos = async (uid: string, por: Favorito[], tirar: string[]) =>
  (await updateJSON<Guardado>(chaveDosFavoritos(uid), v => ({ favoritos: somar(v?.favoritos ?? [], por).filter(f => !tirar.includes(f.k)) })))!.favoritos;
