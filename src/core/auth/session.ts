import { apiClient } from '@/core/api/client'
import { queryClient } from '@/core/queryClient'

// Doit porter le même nom que `cacheName` dans la config du service worker (vite.config.ts)
const CACHE_API = 'api-donnees'

/** Efface les réponses d'API gardées pour la lecture hors ligne (elles appartiennent à la personne connectée). */
export async function purgerCachesApi(): Promise<void> {
  if (typeof caches === 'undefined') return
  await caches.delete(CACHE_API)
}

/**
 * Ferme la session côté serveur, puis vide tout ce qui est gardé sur l'appareil.
 * Hors ligne la fermeture échoue : on le laisse remonter plutôt que de faire croire que c'est fait
 * (le cookie de session ne peut être supprimé que par le serveur).
 */
export async function seDeconnecter(): Promise<void> {
  await apiClient.post<void>('/auth/logout', {})
  queryClient.clear()
  await purgerCachesApi()
}
