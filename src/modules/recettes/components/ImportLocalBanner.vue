<script setup lang="ts">
import { useEnLigne } from '@/core/composables/useEnLigne'
import { useImportLocal } from '../composables/useImportLocal'

const enLigne = useEnLigne()
const { locales, enCours, progression, bilan, erreur, importer, viderLocal, reporter } = useImportLocal()
</script>

<template>
  <!-- Import terminé -->
  <v-alert v-if="bilan" type="success" class="mb-4" title="Recettes importées">
    {{ bilan.importees }} recette(s) importée(s)<span v-if="bilan.ignorees">, {{ bilan.ignorees }} ignorée(s)</span>.
    Vous pouvez maintenant supprimer la copie enregistrée sur cet appareil.
    <template #append>
      <v-btn variant="text" @click="viderLocal">Supprimer la copie locale</v-btn>
    </template>
  </v-alert>

  <!-- Des recettes locales attendent d'être importées -->
  <v-alert v-else-if="locales.length" type="info" class="mb-4" title="Recettes sur cet appareil">
    {{ locales.length }} recette(s) enregistrée(s) sur cet appareil peuvent être ajoutées à votre compte.
    <v-progress-linear v-if="enCours" :model-value="progression" class="mt-3" />
    <p v-if="erreur" class="mt-2">{{ erreur }}</p>
    <template #append>
      <v-btn variant="text" :disabled="enCours" @click="reporter">Plus tard</v-btn>
      <v-btn variant="flat" :loading="enCours" :disabled="!enLigne" @click="importer">Importer</v-btn>
    </template>
  </v-alert>
</template>
