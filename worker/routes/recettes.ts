import { Hono } from 'hono'
import type { AppBindings } from '../env'
import { normalizeTag } from '../lib/text'
import {
  changerFavori, enregistrerRecette, getRecette, idExiste, listRecettes, supprimerRecette,
} from '../db/recettes'
import {
  creationSchema, favoriSchema, idParamSchema, importLotSchema, listeQuerySchema, nouvelleRecetteSchema,
} from '../schemas'
import { valider } from '../validation'

export const recettes = new Hono<AppBindings>()

// GET /api/recettes?q=tarte&tag=dessert&favori=true
recettes.get('/', valider('query', listeQuerySchema), async (c) => {
  const { q, tag, favori } = c.req.valid('query')
  let liste = await listRecettes(c.env.DB, c.get('userId'))
  if (favori === 'true') liste = liste.filter((r) => r.favori)
  if (tag) {
    const n = normalizeTag(tag)
    liste = liste.filter((r) => r.tags.some((t) => normalizeTag(t) === n))
  }
  if (q?.trim()) {
    const n = normalizeTag(q)
    liste = liste.filter(
      (r) =>
        normalizeTag(r.titre).includes(n) ||
        r.ingredients.some((i) => normalizeTag(i.nom).includes(n)) ||
        r.tags.some((t) => normalizeTag(t).includes(n)),
    )
  }
  return c.json(liste)
})

recettes.get('/:id', valider('param', idParamSchema), async (c) => {
  const recette = await getRecette(c.env.DB, c.get('userId'), c.req.valid('param').id)
  return recette ? c.json(recette) : c.json({ error: 'introuvable' }, 404)
})

recettes.post('/', valider('json', creationSchema), async (c) => {
  const { id: idFourni, ...data } = c.req.valid('json')
  const id = idFourni ?? crypto.randomUUID()
  if (await idExiste(c.env.DB, id)) return c.json({ error: 'identifiant_deja_utilise' }, 409)
  await enregistrerRecette(c.env.DB, c.get('userId'), id, data)
  return c.json(await getRecette(c.env.DB, c.get('userId'), id), 201)
})

recettes.put('/:id', valider('param', idParamSchema), valider('json', nouvelleRecetteSchema), async (c) => {
  const { id } = c.req.valid('param')
  const userId = c.get('userId')
  if (!(await getRecette(c.env.DB, userId, id))) return c.json({ error: 'introuvable' }, 404)
  await enregistrerRecette(c.env.DB, userId, id, c.req.valid('json'))
  return c.json(await getRecette(c.env.DB, userId, id))
})

recettes.patch('/:id/favori', valider('param', idParamSchema), valider('json', favoriSchema), async (c) => {
  const ok = await changerFavori(c.env.DB, c.get('userId'), c.req.valid('param').id, c.req.valid('json').favori)
  return ok ? c.json({ ok: true }) : c.json({ error: 'introuvable' }, 404)
})

recettes.delete('/:id', valider('param', idParamSchema), async (c) => {
  const ok = await supprimerRecette(c.env.DB, c.get('userId'), c.req.valid('param').id)
  return ok ? c.body(null, 204) : c.json({ error: 'introuvable' }, 404)
})

// POST /api/recettes/import : import des recettes locales, 5 par requête maximum
recettes.post('/import', valider('json', importLotSchema), async (c) => {
  const userId = c.get('userId')
  const importees: string[] = []
  const conflits: string[] = []
  for (const { id, createdAt, updatedAt, ...data } of c.req.valid('json').recettes) {
    const ok = await enregistrerRecette(c.env.DB, userId, id, data, { createdAt, updatedAt })
    ;(ok ? importees : conflits).push(id)
  }
  return c.json({ importees, conflits })
})
