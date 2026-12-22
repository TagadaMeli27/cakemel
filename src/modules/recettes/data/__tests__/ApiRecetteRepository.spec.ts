import { describe, expect, it, vi } from 'vitest'
import { ApiError, ReseauError, createApiClient, messageErreur } from '@/core/api/client'
import { ApiRecetteRepository } from '../ApiRecetteRepository'
import type { NouvelleRecette } from '../../domain/types'

const donnees: NouvelleRecette = {
  titre: 'Tarte aux pommes',
  description: '',
  portions: 6,
  tempsPrep: 20,
  tempsCuisson: 35,
  source: '',
  notes: '',
  favori: false,
  tags: ['Dessert'],
  ingredients: [{ nom: 'pommes', quantite: 6, unite: '' }],
  etapes: ['Éplucher'],
}

function json(corps: unknown, status = 200) {
  return new Response(JSON.stringify(corps), { status, headers: { 'Content-Type': 'application/json' } })
}

function depot(reponse: () => Response | Promise<Response>) {
  const fetchMock = vi.fn<typeof fetch>(async () => reponse())
  const repo = new ApiRecetteRepository(createApiClient({ fetchImpl: fetchMock }))
  return { repo, fetchMock }
}

describe('ApiRecetteRepository', () => {
  it('list : GET /api/recettes', async () => {
    const { repo, fetchMock } = depot(() => json([{ id: 'a' }]))
    expect(await repo.list()).toEqual([{ id: 'a' }])
    expect(fetchMock).toHaveBeenCalledWith('/api/recettes', expect.objectContaining({ method: 'GET' }))
  })

  it('get : renvoie undefined quand la recette est introuvable (404)', async () => {
    const { repo } = depot(() => json({ error: 'introuvable' }, 404))
    expect(await repo.get('abc')).toBeUndefined()
  })

  it('get : relance les autres erreurs', async () => {
    const { repo } = depot(() => json({ error: 'non_authentifie' }, 401))
    await expect(repo.get('abc')).rejects.toMatchObject({ status: 401, code: 'non_authentifie' })
  })

  it('create : POST avec le corps JSON', async () => {
    const { repo, fetchMock } = depot(() => json({ ...donnees, id: 'x' }, 201))
    const creee = await repo.create(donnees)
    expect(creee.id).toBe('x')
    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe('/api/recettes')
    expect(init).toMatchObject({ method: 'POST', headers: { 'Content-Type': 'application/json' } })
    expect(JSON.parse(String(init?.body))).toEqual(donnees)
  })

  it('update : PUT sur la recette', async () => {
    const { repo, fetchMock } = depot(() => json({ ...donnees, id: 'x' }))
    await repo.update('x', donnees)
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/recettes/x')
    expect(fetchMock.mock.calls[0]![1]).toMatchObject({ method: 'PUT' })
  })

  it('setFavori : PATCH /favori', async () => {
    const { repo, fetchMock } = depot(() => json({ ok: true }))
    await repo.setFavori('x', true)
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/recettes/x/favori')
    expect(JSON.parse(String(fetchMock.mock.calls[0]![1]?.body))).toEqual({ favori: true })
  })

  it('delete : DELETE, réponse 204 sans contenu', async () => {
    const { repo, fetchMock } = depot(() => new Response(null, { status: 204 }))
    await expect(repo.delete('x')).resolves.toBeUndefined()
    expect(fetchMock.mock.calls[0]![1]).toMatchObject({ method: 'DELETE' })
  })

  it("encode l'identifiant dans l'adresse", async () => {
    const { repo, fetchMock } = depot(() => json({}))
    await repo.get('a/b')
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/recettes/a%2Fb')
  })

  it('importLot : POST /recettes/import', async () => {
    const { repo, fetchMock } = depot(() => json({ importees: ['a'], conflits: [] }))
    expect(await repo.importLot([])).toEqual({ importees: ['a'], conflits: [] })
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/recettes/import')
  })

  it('transforme une panne réseau en ReseauError', async () => {
    const { repo } = depot(() => Promise.reject(new TypeError('Failed to fetch')))
    await expect(repo.list()).rejects.toBeInstanceOf(ReseauError)
  })
})

describe('messageErreur', () => {
  it('donne un message lisible selon le type d\'erreur', () => {
    expect(messageErreur(new ReseauError())).toMatch(/joindre le serveur/)
    expect(messageErreur(new ApiError(401, 'non_authentifie'))).toMatch(/connecter/)
    expect(messageErreur(new ApiError(404, 'introuvable'))).toMatch(/Introuvable/)
    expect(messageErreur(new Error('autre'))).toMatch(/erreur est survenue/)
  })
})
