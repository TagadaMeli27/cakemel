import { computed } from 'vue'
import { useRecettes } from './useRecettes'

// Les favoris sont déduits de la liste déjà chargée : pas de requête en plus, et ils restent
// disponibles hors ligne.
export function useRecettesFavoris() {
  const { recettes, chargement, erreur } = useRecettes()
  return {
    recettes: computed(() => recettes.value.filter((r) => r.favori)),
    chargement,
    erreur,
  }
}
