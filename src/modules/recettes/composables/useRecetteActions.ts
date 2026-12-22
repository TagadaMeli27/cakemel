import { useMutation, useQueryClient } from '@tanstack/vue-query'
import { recetteRepository } from '../data/RecetteRepository'
import type { NouvelleRecette, Recette } from '../domain/types'
import { recettesKeys } from './recettesKeys'

/** Les écritures (créer, modifier, favori, supprimer) et le rafraîchissement du cache qui suit. */
export function useRecetteActions() {
  const queryClient = useQueryClient()
  const invaliderTout = () => queryClient.invalidateQueries({ queryKey: recettesKeys.all })

  const creer = useMutation({
    mutationFn: (data: NouvelleRecette) => recetteRepository.create(data),
    onSuccess: invaliderTout,
  })

  const modifier = useMutation({
    mutationFn: ({ id, data }: { id: string; data: NouvelleRecette }) =>
      recetteRepository.update(id, data),
    onSuccess: invaliderTout,
  })

  // Le cœur change tout de suite à l'écran, puis on remet l'ancienne valeur si le serveur refuse.
  const basculerFavori = useMutation({
    mutationFn: ({ id, favori }: { id: string; favori: boolean }) =>
      recetteRepository.setFavori(id, favori),
    onMutate: async ({ id, favori }) => {
      await queryClient.cancelQueries({ queryKey: recettesKeys.all })
      const liste = queryClient.getQueryData<Recette[]>(recettesKeys.liste())
      const detail = queryClient.getQueryData<Recette | null>(recettesKeys.detail(id))
      queryClient.setQueryData<Recette[]>(recettesKeys.liste(), (anciennes) =>
        anciennes?.map((r) => (r.id === id ? { ...r, favori } : r)),
      )
      queryClient.setQueryData<Recette | null>(recettesKeys.detail(id), (ancienne) =>
        ancienne ? { ...ancienne, favori } : ancienne,
      )
      return { liste, detail }
    },
    onError: (_erreur, { id }, contexte) => {
      queryClient.setQueryData(recettesKeys.liste(), contexte?.liste)
      queryClient.setQueryData(recettesKeys.detail(id), contexte?.detail)
    },
    onSettled: invaliderTout,
  })

  const supprimer = useMutation({
    mutationFn: (id: string) => recetteRepository.delete(id),
    onSuccess: (_resultat, id) => {
      // La fiche n'existe plus : on la retire du cache au lieu de la recharger (ce serait un 404)
      queryClient.removeQueries({ queryKey: recettesKeys.detail(id) })
      return queryClient.invalidateQueries({ queryKey: recettesKeys.liste() })
    },
  })

  return { creer, modifier, basculerFavori, supprimer }
}
