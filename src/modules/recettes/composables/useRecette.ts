import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { recetteRepository } from '../data/RecetteRepository'
import type { Recette } from '../domain/types'
import { recettesKeys } from './recettesKeys'

export function useRecette(id: MaybeRefOrGetter<string>) {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: computed(() => recettesKeys.detail(toValue(id))),
    // null = recette introuvable (une requête ne peut pas renvoyer undefined)
    queryFn: async () => (await recetteRepository.get(toValue(id))) ?? null,
    // En attendant la réponse, on affiche la version déjà présente dans la liste
    placeholderData: () =>
      queryClient.getQueryData<Recette[]>(recettesKeys.liste())?.find((r) => r.id === toValue(id)),
  })

  return {
    // undefined = chargement en cours, null = recette introuvable (comme avant)
    recette: computed<Recette | null | undefined>(() =>
      query.isPending.value ? undefined : (query.data.value ?? null),
    ),
    erreur: query.error,
  }
}
