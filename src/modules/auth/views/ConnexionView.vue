<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useEnLigne } from '@/core/composables/useEnLigne'
import { purgerCachesApi } from '@/core/auth/session'
import { queryClient } from '@/core/queryClient'
import { NOMS_FOURNISSEURS, type FournisseurId } from '@/core/auth/moi'

const route = useRoute()
const enLigne = useEnLigne()

const MESSAGES: Record<string, string> = {
  refuse: 'Connexion annulée.',
  etat: 'La connexion a expiré ou a été interrompue. Réessayez.',
  fournisseur: "Le service de connexion n'a pas répondu comme prévu. Réessayez dans un instant.",
  session: 'Votre session a expiré. Reconnectez-vous.',
  non_configure: "Ce mode de connexion n'est pas encore disponible.",
}
const erreur = computed(() => {
  const code = route.query.erreur
  return typeof code === 'string' ? (MESSAGES[code] ?? 'La connexion a échoué. Réessayez.') : ''
})

// Où revenir après la connexion (le Worker n'accepte que des chemins internes)
const next = computed(() => (typeof route.query.next === 'string' ? route.query.next : '/'))
const lien = (fournisseur: FournisseurId) =>
  `/api/auth/${fournisseur}/start?next=${encodeURIComponent(next.value)}`

// Page de connexion = personne déconnectée : on ne garde rien de la session précédente sur l'appareil
onMounted(() => {
  queryClient.clear()
  void purgerCachesApi()
})
</script>

<template>
  <v-container class="d-flex justify-center">
    <v-card max-width="420" width="100%" class="pa-6 mt-6">
      <div class="text-center mb-6">
        <img src="/favicon.svg" alt="" width="56" height="56" />
        <h1 class="text-h5 mt-4">Vos recettes, entre amis</h1>
        <p class="text-medium-emphasis mt-2">
          Gardez vos recettes au même endroit et partagez-les avec ceux que vous invitez.
        </p>
      </div>

      <v-alert v-if="erreur" type="error" class="mb-4" :text="erreur" />
      <v-alert v-if="!enLigne" type="warning" class="mb-4" text="Hors ligne : la connexion est impossible pour le moment." />

      <div class="d-flex flex-column ga-3">
        <v-btn
          v-for="(nom, fournisseur) in NOMS_FOURNISSEURS"
          :key="fournisseur"
          :href="lien(fournisseur)"
          :disabled="!enLigne"
          color="primary"
          variant="flat"
          size="large"
          block
          prepend-icon="mdi-login"
        >
          Continuer avec {{ nom }}
        </v-btn>
      </div>

      <p class="text-caption text-medium-emphasis text-center mt-4">
        Votre compte est créé automatiquement à la première connexion.
      </p>
    </v-card>
  </v-container>
</template>
