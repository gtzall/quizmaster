import { z } from 'zod';
import { MAX_FEITAS } from './folha';

const id = z.string().regex(/^[A-Za-z0-9_-]{8,40}$/);
const ms = z.number().int().min(0).max(7 * 24 * 3600_000);
const prova = z.string().regex(/^[a-z0-9-]{3,60}$/);

export const entregaSchema = z.object({
  id,
  prova,
  versao: z.string().max(40),
  lingua: z.string().max(20).optional(),
  marcas: z.string().regex(/^[A-E.]{1,200}$/),
  so: z.array(z.number().int().min(1).max(200)).min(1).max(200).optional(),
  ms,
  look: z.string().max(30),
  desafio: z.string().max(20).optional(),
});

export const feitasSchema = z.object({
  feitas: z
    .array(
      z.object({
        id,
        prova,
        versao: z.string().max(40),
        certas: z.number().int().min(0).max(200),
        total: z.number().int().min(1).max(200),
        ms,
        em: z.iso.datetime(),
        erradas: z.array(z.number().int().min(1).max(200)).max(200),
        vazias: z.array(z.number().int().min(1).max(200)).max(200).optional(),
      })
    )
    .max(MAX_FEITAS),
});
