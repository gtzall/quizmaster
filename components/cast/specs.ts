import { grafite, nanquim, rabisco } from './robots';
import { apontador, borracha, clipe, lapis } from './supplies-a';
import { cola, giz, marcaTexto, regua } from './supplies-b';
import type { CharacterId, Spec } from './types';

export const SPECS: Record<CharacterId, Spec> = { borracha, apontador, lapis, clipe, regua, cola, 'marca-texto': marcaTexto, giz, rabisco, grafite, nanquim };
