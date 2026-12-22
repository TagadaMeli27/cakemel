<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import type { RouteLocationRaw } from 'vue-router'
import { useDisplay } from 'vuetify'
import { messageErreur } from '@/core/api/client'
import { NOMS_FOURNISSEURS, type FournisseurId } from '@/core/auth/moi'
import { seDeconnecter } from '@/core/auth/session'
import { useEnLigne } from '@/core/composables/useEnLigne'
import { useMoi } from '@/core/composables/useMoi'

const APP_NAME = 'Cakemel'

// true sur téléphone (et petite tablette), false sur grand écran
const { mobile } = useDisplay()
const enLigne = useEnLigne()

const route = useRoute()
const router = useRouter()

const titre = computed(() => (route.meta.titre as string | undefined) ?? APP_NAME)
const avecRetour = computed(() => route.meta.retour === true)
// Page de connexion : ni menu ni compte
const publique = computed(() => route.meta.public === true)

const { moi } = useMoi(() => !publique.value)
const nomFournisseur = (f: FournisseurId) => NOMS_FOURNISSEURS[f]
const comptesLies = computed(() => moi.value?.fournisseurs.map(nomFournisseur).join(', '))
const initiale = computed(() => moi.value?.nom.trim().charAt(0).toUpperCase() ?? '?')
// Les comptes (Google, Discord) que l'on peut encore relier au sien
const aRelier = computed(() =>
  (Object.keys(NOMS_FOURNISSEURS) as FournisseurId[]).filter((f) => !moi.value?.fournisseurs.includes(f)),
)
const lienRelier = (f: FournisseurId) => `/api/auth/${f}/start?lier=1&next=${encodeURIComponent(route.fullPath.split('?')[0] ?? '/')}`

const message = ref('')
const messageErreurCompte = ref('')

async function deconnexion() {
  try {
    await seDeconnecter()
    await router.replace({ name: 'connexion' })
  } catch (e) {
    messageErreurCompte.value = messageErreur(e)
  }
}

// Retour du Worker après avoir relié un second compte : ?lien=ok ou ?lien=deja_lie
watch(
  () => route.query.lien,
  (lien) => {
    if (typeof lien !== 'string') return
    message.value = lien === 'ok' ? 'Compte relié.' : 'Ce compte est déjà utilisé par une autre personne.'
    const reste = Object.fromEntries(Object.entries(route.query).filter(([cle]) => cle !== 'lien'))
    void router.replace({ query: reste })
  },
  { immediate: true },
)

// Retour à la page précédente, ou à la liste si on est arrivé directement sur cette adresse
function retour() {
  if (window.history.state?.back) router.back()
  else router.push({ name: 'recettes-liste' })
}

type Entree = {
  titre: string
  icone: string
  to?: RouteLocationRaw // absent = pas de lien
  exact?: boolean
  disabled?: boolean
}

const items: Entree[] = [
  {
    titre: 'Favoris',
    icone: 'mdi-heart',
    to: { name: 'recettes-favoris' },
    exact: true,
  },
  {
    titre: 'Recettes',
    icone: 'mdi-book-open-variant',
    to: { name: 'recettes-liste' },
    exact: true,
  },
  // TEMPORAIRE : accès à la page de test des couleurs
  { titre: 'Thème', icone: 'mdi-palette-outline', to: '/theme' },
]
</script>

<template>
  <v-app>
    <v-app-bar>
      <v-btn v-if="avecRetour" icon="mdi-arrow-left" aria-label="Retour" @click="retour" />
      <img v-else src="/favicon.svg" alt="" width="32" height="32" class="ml-4" />
      <v-app-bar-title>{{ titre }}</v-app-bar-title>

      <template v-if="!publique" #append>
        <v-menu>
          <template #activator="{ props }">
            <v-btn v-bind="props" icon aria-label="Mon compte">
              <v-avatar size="32" :image="moi?.avatar ?? undefined">
                <span v-if="!moi?.avatar">{{ initiale }}</span>
              </v-avatar>
            </v-btn>
          </template>
          <v-list>
            <v-list-item
              :title="moi?.nom"
              :subtitle="comptesLies"
            />
            <v-divider />
            <v-list-item
              v-for="f in aRelier"
              :key="f"
              :href="lienRelier(f)"
              :disabled="!enLigne"
              prepend-icon="mdi-link-variant"
              :title="`Relier ${nomFournisseur(f)}`"
            />
            <v-list-item
              prepend-icon="mdi-logout"
              title="Se déconnecter"
              :disabled="!enLigne"
              @click="deconnexion"
            />
          </v-list>
        </v-menu>
      </template>
    </v-app-bar>

    <!-- Grand écran : menu latéral réduit, qui se déploie au survol -->
    <v-navigation-drawer v-if="!mobile && !publique" permanent rail expand-on-hover>
      <v-list nav>
        <v-list-item
          v-for="item in items"
          :key="item.titre"
          :to="item.to"
          :exact="item.exact"
          :disabled="item.disabled"
          :prepend-icon="item.icone"
          :title="item.titre"
        />
      </v-list>
    </v-navigation-drawer>

    <v-main>
      <v-alert
        v-if="!enLigne"
        type="warning"
        variant="flat"
        density="compact"
        rounded="0"
        icon="mdi-wifi-off"
        text="Hors ligne : consultation seulement"
      />
      <RouterView />
    </v-main>

    <v-snackbar :model-value="!!message" @update:model-value="message = ''">{{ message }}</v-snackbar>
    <v-snackbar :model-value="!!messageErreurCompte" color="error" @update:model-value="messageErreurCompte = ''">
      {{ messageErreurCompte }}
    </v-snackbar>

    <!-- Téléphone : barre du bas, à portée de pouce -->
    <v-bottom-navigation v-if="mobile && !publique" grow color="primary" elevation="0">
      <v-btn
        v-for="item in items"
        :key="item.titre"
        :to="item.to"
        :exact="item.exact"
        :disabled="item.disabled"
      >
        <v-icon>{{ item.icone }}</v-icon>
        {{ item.titre }}
      </v-btn>
    </v-bottom-navigation>
  </v-app>
</template>