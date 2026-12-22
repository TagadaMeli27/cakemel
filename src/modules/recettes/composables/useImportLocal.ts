import { onMounted, ref } from 'vue'
import { useQueryClient } from '@tanstack/vue-query'
import { messageErreur } from '@/core/api/client'
import { ApiRecetteRepository } from '../data/ApiRecetteRepository'
import { DexieRecetteRepository } from '../data/DexieRecetteRepository'
import { nettoyerPourImport } from '../data/nettoyerImport'
import type { Recette } from '../domain/types'
import { recettesKeys } from './recettesKeys'

const CLE_TERMINE = 'cakemel.import-local.termine'
const TAILLE_LOT = 5 // limite du Worker (plan gratuit Cloudflare)

export interface BilanImportLocal {
  importees: number
  ignorees: number
}

/**
 * Migration unique : envoie les recettes enregistrées sur cet appareil (ancienne version, IndexedDB)
 * vers le compte. L'import est un « upsert » : le relancer ne crée pas de doublons, mais il remplacerait
 * une recette déjà modifiée sur le serveur, d'où l'indicateur « terminé » mémorisé après un import réussi.
 */
export function useImportLocal() {
  const queryClient = useQueryClient()
  const dexie = new DexieRecetteRepository()
  const api = new ApiRecetteRepository()

  const locales = ref<Recette[]>([])
  const enCours = ref(false)
  const progression = ref(0) // 0 à 100
  const bilan = ref<BilanImportLocal | null>(null)
  const erreur = ref('')

  async function baseLocaleExiste(): Promise<boolean> {
    // Évite de créer une base vide chez les personnes qui n'ont jamais utilisé la version locale
    if (typeof indexedDB === 'undefined') return false
    if (!indexedDB.databases) return true
    return (await indexedDB.databases()).some((d) => d.name === 'cakemel')
  }

  async function detecter() {
    if (localStorage.getItem(CLE_TERMINE)) return
    if (!(await baseLocaleExiste())) return
    locales.value = await dexie.list()
  }

  async function importer() {
    enCours.value = true
    erreur.value = ''
    progression.value = 0
    try {
      const pretes = locales.value.map(nettoyerPourImport).filter((r): r is Recette => r !== null)
      const ignorees = locales.value.length - pretes.length
      let importees = 0
      for (let i = 0; i < pretes.length; i += TAILLE_LOT) {
        const resultat = await api.importLot(pretes.slice(i, i + TAILLE_LOT))
        importees += resultat.importees.length
        progression.value = Math.round(((i + TAILLE_LOT) / pretes.length) * 100)
      }
      localStorage.setItem(CLE_TERMINE, new Date().toISOString())
      bilan.value = { importees, ignorees }
      await queryClient.invalidateQueries({ queryKey: recettesKeys.all })
    } catch (e) {
      erreur.value = messageErreur(e)
    } finally {
      enCours.value = false
      progression.value = 100
    }
  }

  /** Supprime la copie locale une fois l'import vérifié. */
  async function viderLocal() {
    await dexie.clear()
    locales.value = []
    bilan.value = null
  }

  /** « Plus tard » : on masque la bannière jusqu'au prochain chargement de l'appli. */
  function reporter() {
    locales.value = []
  }

  onMounted(() => {
    detecter().catch((e) => console.error(e))
  })

  return { locales, enCours, progression, bilan, erreur, importer, viderLocal, reporter }
}
