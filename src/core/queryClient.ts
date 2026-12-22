import { MutationCache, QueryCache, QueryClient } from '@tanstack/vue-query'
import { ApiError } from '@/core/api/client'
import { moiKey } from '@/core/auth/moi'

/** Session expirée ou absente : on oublie la personne connectée et on renvoie vers la page de connexion. */
function surErreur(erreur: unknown) {
  if (!(erreur instanceof ApiError) || erreur.status !== 401) return
  queryClient.removeQueries({ queryKey: moiKey })
  // Import différé : le routeur utilise lui-même ce client (évite une dépendance circulaire)
  void import('@/router').then(({ default: router }) => {
    const actuelle = router.currentRoute.value
    if (actuelle.meta.public === true) return
    void router.push({ name: 'connexion', query: { next: actuelle.fullPath } })
  })
}

export const queryClient = new QueryClient({
  // La requête « moi » est gérée par la garde du routeur : si le gestionnaire global s'en mêlait aussi,
  // les deux redirections se marcheraient dessus.
  queryCache: new QueryCache({
    onError: (erreur, query) => {
      if (query.queryKey[0] !== moiKey[0]) surErreur(erreur)
    },
  }),
  mutationCache: new MutationCache({ onError: surErreur }),
  defaultOptions: {
    queries: {
      // Hors ligne, on tente quand même la requête : le service worker peut répondre depuis son cache.
      networkMode: 'offlineFirst',
      staleTime: 30_000,
      // On ne relance pas une réponse d'erreur du serveur (401, 404...), seulement les pannes réseau.
      retry: (nombre, erreur) => !(erreur instanceof ApiError) && navigator.onLine && nombre < 2,
    },
    mutations: {
      // Les écritures échouent tout de suite hors ligne au lieu d'attendre silencieusement le retour du réseau.
      networkMode: 'always',
    },
  },
})
