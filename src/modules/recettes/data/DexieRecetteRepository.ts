import { db, type CakemelDatabase } from '@/core/db/database'
import type { Recette } from '../domain/types'

/**
 * Ancienne source de données (IndexedDB, sur l'appareil).
 * Elle ne sert plus qu'à retrouver les recettes locales pour les importer sur le serveur.
 * Une fois la migration terminée chez tout le monde, on pourra supprimer ce fichier,
 * `core/db/database.ts` et la dépendance `dexie`.
 */
export class DexieRecetteRepository {
  private readonly database: CakemelDatabase

  constructor(database: CakemelDatabase = db) {
    this.database = database
  }

  list(): Promise<Recette[]> {
    return this.database.recettes.orderBy('titre').toArray()
  }

  async clear(): Promise<void> {
    await this.database.recettes.clear()
  }
}
