import { readonly, ref } from 'vue'

// Un seul état partagé par toute l'application
const enLigne = ref(typeof navigator === 'undefined' ? true : navigator.onLine)

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => (enLigne.value = true))
  window.addEventListener('offline', () => (enLigne.value = false))
}

/** true quand l'appareil a du réseau. Sert à désactiver les actions d'écriture hors ligne. */
export function useEnLigne() {
  return readonly(enLigne)
}
