import type { RouteRecordRaw } from 'vue-router'

export const authRoutes: RouteRecordRaw[] = [
  {
    path: '/connexion',
    name: 'connexion',
    component: () => import('./views/ConnexionView.vue'),
    // public : accessible sans être connecté
    meta: { titre: 'Connexion', public: true },
  },
]
