import { computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { recetteRepository } from '../data/RecetteRepository'
import { recettesKeys } from './recettesKeys'

export function useRecettes() {
  const query = useQuery({
    queryKey: recettesKeys.liste(),
    queryFn: () => recetteRepository.list(),
  })

  return {
    recettes: computed(() => query.data.value ?? []),
    // true seulement au tout premier chargement (ensuite on affiche les données en cache)
    chargement: query.isPending,
    erreur: query.error,
  }
}
