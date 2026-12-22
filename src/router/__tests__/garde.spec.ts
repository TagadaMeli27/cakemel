// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import router from '@/router'
import { queryClient } from '@/core/queryClient'

// Les vues ne sont pas l'objet du test (et Vuetify ne se charge pas hors navigateur) : on les remplace par une coquille vide
const coquille = { default: { render: () => null } }
vi.mock('@/modules/recettes/views/ListView.vue', () => coquille)
vi.mock('@/modules/recettes/views/FavorisListView.vue', () => coquille)
vi.mock('@/modules/recettes/views/DetailView.vue', () => coquille)
vi.mock('@/modules/recettes/views/EditView.vue', () => coquille)
vi.mock('@/modules/recettes/views/ThemePreview.vue', () => coquille)
vi.mock('@/modules/auth/views/ConnexionView.vue', () => coquille)

const moi = { id: 'u1', nom: 'Alice', avatar: null, fournisseurs: ['google'] }

function reponseMoi(statut: number, corps: unknown) {
  return () => Promise.resolve(new Response(JSON.stringify(corps), { status: statut, headers: { 'Content-Type': 'application/json' } }))
}

async function aller(chemin: string) {
  await router.push(chemin)
  await router.isReady()
  return router.currentRoute.value
}

describe('garde de route (connexion)', () => {
  beforeEach(async () => {
    queryClient.clear()
    vi.stubGlobal('fetch', vi.fn(reponseMoi(200, moi)))
    await router.replace('/connexion') // point de départ neutre
  })
  afterEach(() => vi.unstubAllGlobals())

  it('laisse passer une personne connectée', async () => {
    expect((await aller('/favoris')).name).toBe('recettes-favoris')
  })

  it('renvoie vers la connexion, en retenant la page voulue, quand la session n\'existe plus', async () => {
    vi.stubGlobal('fetch', vi.fn(reponseMoi(401, { error: 'non_authentifie' })))
    queryClient.clear()
    const route = await aller('/recettes/abc?x=1')
    expect(route.name).toBe('connexion')
    expect(route.query.next).toBe('/recettes/abc?x=1')
  })

  it('laisse passer hors ligne : on ne peut pas savoir, les recettes viennent du cache', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))))
    queryClient.clear()
    expect((await aller('/favoris')).name).toBe('recettes-favoris')
  })

  it('laisse passer quand le serveur est en panne (500)', async () => {
    vi.stubGlobal('fetch', vi.fn(reponseMoi(500, { error: 'erreur_interne' })))
    queryClient.clear()
    expect((await aller('/favoris')).name).toBe('recettes-favoris')
  })

  it('renvoie une personne déjà connectée de la page de connexion vers sa destination', async () => {
    expect((await aller('/connexion?next=/favoris')).fullPath).toBe('/favoris')
  })

  it('ignore une destination qui ne serait pas un chemin interne', async () => {
    expect((await aller('/connexion?next=//evil.com')).fullPath).toBe('/')
  })

  it('affiche la page de connexion à une personne déconnectée', async () => {
    vi.stubGlobal('fetch', vi.fn(reponseMoi(401, { error: 'non_authentifie' })))
    queryClient.clear()
    expect((await aller('/connexion?erreur=refuse')).name).toBe('connexion')
  })
})
