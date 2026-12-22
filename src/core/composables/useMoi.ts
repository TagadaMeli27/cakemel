import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { fetchMoi, moiKey } from '@/core/auth/moi'

/** La personne connectée. `actif` permet de ne rien demander sur la page de connexion. */
export function useMoi(actif: MaybeRefOrGetter<boolean> = true) {
  const query = useQuery({
    queryKey: moiKey,
    queryFn: fetchMoi,
    staleTime: 5 * 60_000,
    retry: false,
    enabled: computed(() => toValue(actif)),
  })
  return { moi: computed(() => query.data.value ?? null) }
}
