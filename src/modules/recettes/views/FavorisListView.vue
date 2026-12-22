<script setup lang="ts">
import { useRecettesFavoris } from '../composables/useRecettesFavoris.ts'
import RecetteCard from '../components/RecetteCard.vue'
import { messageErreur } from '@/core/api/client'

const { recettes, chargement, erreur } = useRecettesFavoris()
</script>

<template>
  <v-container>
    <v-progress-linear v-if="chargement" indeterminate />
    <v-alert v-else-if="erreur" type="error" :text="messageErreur(erreur)" />
    <p v-else-if="recettes.length === 0" class="text-medium-emphasis">Aucune recette favorite pour l'instant.</p>

    <v-row>
      <v-col v-for="r in recettes" :key="r.id" cols="12" sm="6">
        <RecetteCard :recette="r" class="h-100" />
      </v-col>
    </v-row>
  </v-container>
</template>
