import { ApiError, apiClient, type ApiClient } from '@/core/api/client'
import type { NouvelleRecette, Recette } from '../domain/types'
import type { RecetteRepository } from './RecetteRepository'

export interface BilanImport {
  importees: string[]
  conflits: string[]
}

export class ApiRecetteRepository implements RecetteRepository {
  private readonly api: ApiClient

  // Le client HTTP est injectable : on peut passer un faux client dans les tests
  constructor(api: ApiClient = apiClient) {
    this.api = api
  }

  list(): Promise<Recette[]> {
    return this.api.get<Recette[]>('/recettes')
  }

  async get(id: string): Promise<Recette | undefined> {
    try {
      return await this.api.get<Recette>(`/recettes/${encodeURIComponent(id)}`)
    } catch (erreur) {
      if (erreur instanceof ApiError && erreur.status === 404) return undefined
      throw erreur
    }
  }

  create(data: NouvelleRecette): Promise<Recette> {
    return this.api.post<Recette>('/recettes', data)
  }

  update(id: string, data: NouvelleRecette): Promise<Recette> {
    return this.api.put<Recette>(`/recettes/${encodeURIComponent(id)}`, data)
  }

  async setFavori(id: string, favori: boolean): Promise<void> {
    await this.api.patch(`/recettes/${encodeURIComponent(id)}/favori`, { favori })
  }

  delete(id: string): Promise<void> {
    return this.api.delete(`/recettes/${encodeURIComponent(id)}`)
  }

  /** Import des recettes locales : 5 recettes par appel au maximum (limite du Worker). */
  importLot(recettes: Recette[]): Promise<BilanImport> {
    return this.api.post<BilanImport>('/recettes/import', { recettes })
  }
}
