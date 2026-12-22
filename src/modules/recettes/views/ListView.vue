<script setup lang="ts">
import { useRecettes } from '../composables/useRecettes'
import RecetteCard from '../components/RecetteCard.vue'
import ImportLocalBanner from '../components/ImportLocalBanner.vue'
import { useDisplay } from 'vuetify'
import { messageErreur } from '@/core/api/client'
import { useEnLigne } from '@/core/composables/useEnLigne'

const { recettes, chargement, erreur } = useRecettes()
const { mobile } = useDisplay()
const enLigne = useEnLigne()
</script>

<!-- <RouterLink :to="{ name: 'recette-detail', params: { id: r.id } }"> pour naviguer à différents endroits -->
<template>
  <v-container>
    <ImportLocalBanner />

    <v-progress-linear v-if="chargement" indeterminate />
    <v-alert v-else-if="erreur" type="error" :text="messageErreur(erreur)" />
    <p v-else-if="recettes.length === 0" class="text-medium-emphasis">Aucune recette pour l'instant.</p>

    <v-row>
      <v-col v-for="r in recettes" :key="r.id" cols="12" sm="6">
        <RecetteCard :recette="r" class="h-100" />
      </v-col>
    </v-row>
  </v-container>

  <v-fab
    icon="mdi-plus"
    color="primary"
    location="bottom end"
    app
    appear
    :disabled="!enLigne"
    :style="mobile ? { bottom: '56px' } : undefined"
    :to="{ name: 'recette-creation' }"
    aria-label="Ajouter une recette"
  />
</template>
