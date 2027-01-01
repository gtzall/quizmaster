import { z } from 'zod';
import { METAS } from '../acervo/plano';
import { mesmoPlano, qualFica, SEM_HORA, type Plano, type PlanoGuardado } from '../plano';
import { getJSON, updateJSON } from './store';

export const planoSchema = z.strictObject({
  plano: z.strictObject({ meta: z.enum(METAS.map(m => m.id)), semanas: z.enum(['5', '13', '26']), desde: z.iso.date() }).nullable(),
  em: z.iso.datetime().default(SEM_HORA),
});

export const chaveDoPlano = (uid: string) => `planos/${uid}.json`;
export const planoDe = async (uid: string) => (await getJSON<PlanoGuardado>(chaveDoPlano(uid))) ?? null;

/** Puts what arrived beside what the account has and keeps one. `outro` is the plan that did not stay, when there was one. */
export async function juntarPlano(uid: string, chegou: PlanoGuardado, agora = Date.now()): Promise<PlanoGuardado & { outro: Plano | null }> {
  // A clock that runs ahead does not win over every change to come.
  const novo = { ...chegou, em: [new Date(chegou.em).toISOString(), new Date(agora).toISOString()].sort()[0] };
  let [fica, outro] = [novo as PlanoGuardado, null as Plano | null];
  await updateJSON<PlanoGuardado>(chaveDoPlano(uid), tem => {
    fica = qualFica(tem, novo);
    const sai = fica === novo ? (tem?.plano ?? null) : novo.plano;
    outro = mesmoPlano(sai, fica.plano) ? null : sai;
    return fica === novo ? novo : null;
  });
  return { ...fica, outro };
}
