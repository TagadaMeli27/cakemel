import { createRouter, createWebHistory } from 'vue-router'
import { ApiError } from '@/core/api/client'
import { fetchMoi, moiKey } from '@/core/auth/moi'
import { queryClient } from '@/core/queryClient'
import { authRoutes } from '@/modules/auth/routes'
import { recettesRoutes } from '@/modules/recettes/routes'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [...authRoutes, ...recettesRoutes],
})

/** La personne connectée, null si la session n'existe plus, undefined si on ne sait pas (hors ligne, panne). */
async function connaitreMoi() {
  try {
    // retry: false : hors ligne, on ne fait pas attendre la navigation
    return await queryClient.fetchQuery({ queryKey: moiKey, queryFn: fetchMoi, staleTime: 5 * 60_000, retry: false })
  } catch (erreur) {
    return erreur instanceof ApiError && erreur.status === 401 ? null : undefined
  }
}

router.beforeEach(async (to) => {
  const moi = await connaitreMoi()

  if (to.meta.public === true) {
    // Déjà connecté : inutile de passer par la page de connexion
    if (moi) {
      const next = typeof to.query.next === 'string' ? to.query.next : '/'
      return next.startsWith('/') && !next.startsWith('//') ? next : '/'
    }
    return true
  }

  // moi === undefined : hors ligne ou serveur injoignable. On laisse passer : les recettes déjà
  // consultées viennent du cache du service worker, et une vraie session expirée sera détectée au retour du réseau.
  if (moi === null) return { name: 'connexion', query: { next: to.fullPath } }
  return true
})

export default router
