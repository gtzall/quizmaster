import { z } from 'zod';
import { certeza, COMPETENCIAS, ZEROS } from './criterios';
import { CABE } from './linhas';
import { MAX_PLANO, MAX_TEXTO, NIVEIS } from './regras';
import { TEMAS } from './temas';

const id = z.uuid();
const plano = z.string().max(MAX_PLANO);
const marcas = new Set<string>([...COMPETENCIAS.flatMap(c => c.perguntas.map(p => p.id)), ...ZEROS.map(x => x.id), ...COMPETENCIAS.map((_, i) => certeza(i))]);
const quando = z.number().int().min(0).max(8.64e15);

export const redacaoSchema = z.object({
  id,
  tema: z.string().refine(t => TEMAS.some(x => x.id === t), 'Não achamos esse tema.'),
  modo: z.enum(['tela', 'papel']),
  estado: z.enum(['escrevendo', 'revisando', 'feita']),
  plano: z.object({ tese: plano, arg1: plano, arg2: plano, proposta: plano }),
  texto: z.string().max(MAX_TEXTO),
  linhasNoPapel: z.number().int().min(0).max(60).nullable(),
  letra: z.number().int().min(CABE.min).max(CABE.max),
  limite: z.number().int().min(0).max(360).nullable(),
  ms: z.number().int().min(0).max(7 * 86_400_000),
  criada: quando,
  mudada: quando,
  sim: z.array(z.string().refine(m => marcas.has(m))).max(marcas.size),
  notas: z.array(z.union(NIVEIS.map(n => z.literal(n))).nullable()).length(5),
  de: id.nullable(),
  prova: z.string().regex(/^enem-[a-z0-9-]{3,50}$/).nullable(),
});
/** `base`: the revision of the account this copy was made from. 0 when the account never had it. */
export const guardarSchema = z.object({ redacao: redacaoSchema, base: z.number().int().min(0) });
