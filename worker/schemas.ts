import { z } from 'zod'

export const ingredientSchema = z.object({
  nom: z.string().trim().min(1).max(200),
  quantite: z.number().min(0).nullable(),
  unite: z.string().trim().max(30).default(''),
})

// Même forme que NouvelleRecette côté front (src/modules/recettes/domain/types.ts)
export const nouvelleRecetteSchema = z.object({
  titre: z.string().trim().min(1).max(200),
  description: z.string().max(5000).default(''),
  portions: z.number().int().positive().nullable().default(null),
  tempsPrep: z.number().int().min(0).nullable().default(null),
  tempsCuisson: z.number().int().min(0).nullable().default(null),
  source: z.string().max(500).default(''),
  notes: z.string().max(5000).default(''),
  favori: z.boolean().default(false),
  tags: z.array(z.string().trim().min(1).max(40)).max(30).default([]),
  ingredients: z.array(ingredientSchema).max(100).default([]),
  etapes: z.array(z.string().trim().min(1).max(5000)).max(100).default([]),
})

export const creationSchema = nouvelleRecetteSchema.extend({
  id: z.uuid().optional(),
})

// Import des recettes locales (Dexie) : on garde leurs identifiants et leurs dates.
export const recetteImportSchema = nouvelleRecetteSchema.extend({
  id: z.uuid(),
  createdAt: z.iso.datetime().optional(),
  updatedAt: z.iso.datetime().optional(),
})

// Par lot de 5 maximum : le plan gratuit limite le nombre de requêtes D1 par appel.
export const importLotSchema = z.object({
  recettes: z.array(recetteImportSchema).min(1).max(5),
})

export const favoriSchema = z.object({ favori: z.boolean() })
export const idParamSchema = z.object({ id: z.uuid() })
export const listeQuerySchema = z.object({
  q: z.string().optional(),
  tag: z.string().optional(),
  favori: z.enum(['true', 'false']).optional(),
})

export type NouvelleRecette = z.infer<typeof nouvelleRecetteSchema>
export interface Recette extends NouvelleRecette {
  id: string
  createdAt: string
  updatedAt: string
}
