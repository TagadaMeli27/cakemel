<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { messageErreur } from '@/core/api/client'
import { useEnLigne } from '@/core/composables/useEnLigne'
import RecetteForm from '../components/RecetteForm.vue'
import { recetteRepository } from '../data/RecetteRepository'
import { useRecetteActions } from '../composables/useRecetteActions'
import type { NouvelleRecette, Recette } from '../domain/types'

const props = defineProps<{ id?: string }>()
const router = useRouter()
const enLigne = useEnLigne()
const { creer, modifier } = useRecetteActions()

const recette = ref<Recette>()
const introuvable = ref(false)
const erreur = ref('')

onMounted(async () => {
  if (!props.id) return
  try {
    const r = await recetteRepository.get(props.id)
    if (r) recette.value = r
    else introuvable.value = true
  } catch (e) {
    erreur.value = messageErreur(e)
  }
})

async function save(data: NouvelleRecette) {
  erreur.value = ''
  try {
    if (props.id) {
      await modifier.mutateAsync({ id: props.id, data })
      router.push({ name: 'recette-detail', params: { id: props.id } })
    } else {
      const creee = await creer.mutateAsync(data)
      router.push({ name: 'recette-detail', params: { id: creee.id } })
    }
    router.push({ name: 'recettes-liste' })
  } catch (e) {
    erreur.value = messageErreur(e)
  }
}

function annuler() {
  if (props.id) router.push({ name: 'recette-detail', params: { id: props.id } })
  else router.push({ name: 'recettes-liste' })
}
</script>

<template>
  <v-container>
    <v-alert v-if="introuvable" type="warning" text="Recette introuvable" />
    <v-alert v-if="!enLigne" type="warning" class="mb-4" text="Hors ligne : l'enregistrement est impossible pour le moment." />
    <v-alert v-if="erreur" type="error" class="mb-4" :text="erreur" />

    <!-- v-if : le formulaire copie `initial` une seule fois, il doit donc attendre le chargement -->
    <RecetteForm
      v-if="!introuvable && (!id || recette)"
      :initial="recette"
      :en-cours="creer.isPending.value || modifier.isPending.value"
      :desactive="!enLigne"
      @save="save"
      @cancel="annuler"
    />
  </v-container>
</template>
