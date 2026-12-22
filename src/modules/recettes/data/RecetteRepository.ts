import type { NouvelleRecette, Recette } from '../domain/types'
import { ApiRecetteRepository } from './ApiRecetteRepository'

/** Ce que les écrans attendent d'une source de recettes. */
export interface RecetteRepository {
  list(): Promise<Recette[]>
  get(id: string): Promise<Recette | undefined>
  create(data: NouvelleRecette): Promise<Recette>
  /** Remplace entièrement la recette : il faut donc envoyer tous les champs. */
  update(id: string, data: NouvelleRecette): Promise<Recette>
  setFavori(id: string, favori: boolean): Promise<void>
  delete(id: string): Promise<void>
}

// Les recettes vivent maintenant côté serveur (Worker + D1).
export const recetteRepository: RecetteRepository = new ApiRecetteRepository()
