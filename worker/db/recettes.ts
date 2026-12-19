import { normalizeTag } from '../lib/text'
import type { NouvelleRecette, Recette } from '../schemas'

interface RecetteRow {
  id: string
  title: string
  description: string
  servings: number | null
  prep_minutes: number | null
  cook_minutes: number | null
  source: string
  notes: string
  is_favorite: number
  created_at: string
  updated_at: string
}
interface IngredientRow { recipe_id: string; label: string; quantity: number | null; unit: string }
interface EtapeRow { recipe_id: string; body: string }
interface TagRow { recipe_id: string; name: string }

function assembler(
  recettes: RecetteRow[],
  ingredients: IngredientRow[],
  etapes: EtapeRow[],
  tags: TagRow[],
): Recette[] {
  const parRecette = <T extends { recipe_id: string }>(lignes: T[]) => {
    const map = new Map<string, T[]>()
    for (const l of lignes) (map.get(l.recipe_id) ?? map.set(l.recipe_id, []).get(l.recipe_id)!).push(l)
    return map
  }
  const ing = parRecette(ingredients)
  const eta = parRecette(etapes)
  const tg = parRecette(tags)
  return recettes.map((r) => ({
    id: r.id,
    titre: r.title,
    description: r.description,
    portions: r.servings,
    tempsPrep: r.prep_minutes,
    tempsCuisson: r.cook_minutes,
    source: r.source,
    notes: r.notes,
    favori: r.is_favorite === 1,
    tags: (tg.get(r.id) ?? []).map((t) => t.name),
    ingredients: (ing.get(r.id) ?? []).map((i) => ({ nom: i.label, quantite: i.quantity, unite: i.unit })),
    etapes: (eta.get(r.id) ?? []).map((e) => e.body),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }))
}

/** 4 requêtes en un seul aller-retour, quel que soit le nombre de recettes. */
async function charger(db: D1Database, ownerId: string, recetteId?: string): Promise<Recette[]> {
  const filtre = recetteId ? ' AND r.id = ?2' : ''
  const params = recetteId ? [ownerId, recetteId] : [ownerId]
  const [r, i, e, t] = await db.batch([
    db.prepare(`SELECT r.* FROM recipes r WHERE r.owner_id = ?1${filtre} ORDER BY r.title COLLATE NOCASE`).bind(...params),
    db.prepare(`SELECT i.recipe_id, i.label, i.quantity, i.unit FROM ingredients i JOIN recipes r ON r.id = i.recipe_id WHERE r.owner_id = ?1${filtre} ORDER BY i.recipe_id, i.position`).bind(...params),
    db.prepare(`SELECT s.recipe_id, s.body FROM steps s JOIN recipes r ON r.id = s.recipe_id WHERE r.owner_id = ?1${filtre} ORDER BY s.recipe_id, s.position`).bind(...params),
    db.prepare(`SELECT rt.recipe_id, t.name FROM recipe_tags rt JOIN tags t ON t.id = rt.tag_id JOIN recipes r ON r.id = rt.recipe_id WHERE r.owner_id = ?1${filtre} ORDER BY t.name_normalized`).bind(...params),
  ])
  return assembler(
    r!.results as RecetteRow[],
    i!.results as IngredientRow[],
    e!.results as EtapeRow[],
    t!.results as TagRow[],
  )
}

export const listRecettes = (db: D1Database, ownerId: string) => charger(db, ownerId)

export async function getRecette(db: D1Database, ownerId: string, id: string): Promise<Recette | undefined> {
  return (await charger(db, ownerId, id))[0]
}

export async function idExiste(db: D1Database, id: string): Promise<boolean> {
  return (await db.prepare('SELECT 1 AS x FROM recipes WHERE id = ?').bind(id).first()) !== null
}

/**
 * Crée ou remplace une recette (avec ingrédients, étapes et tags) en UN lot atomique.
 * Les ingrédients, étapes et tags sont envoyés en JSON et dépliés par json_each :
 * le nombre de requêtes reste constant (8), quelle que soit la taille de la recette.
 * Retourne false si l'identifiant appartient à quelqu'un d'autre (rien n'est alors modifié).
 */
export async function enregistrerRecette(
  db: D1Database,
  ownerId: string,
  id: string,
  data: NouvelleRecette,
  dates: { createdAt?: string; updatedAt?: string } = {},
): Promise<boolean> {
  const maintenant = new Date().toISOString()
  const tagsUniques = new Map<string, { id: string; name: string; norm: string }>()
  for (const nom of data.tags) {
    const norm = normalizeTag(nom)
    if (norm && !tagsUniques.has(norm)) tagsUniques.set(norm, { id: crypto.randomUUID(), name: nom, norm })
  }
  const tagsJson = JSON.stringify([...tagsUniques.values()])
  const proprietaire = 'EXISTS (SELECT 1 FROM recipes WHERE id = ?1 AND owner_id = ?3)'

  const resultats = await db.batch([
    db.prepare(`INSERT INTO recipes (id, owner_id, title, description, servings, prep_minutes, cook_minutes, source, notes, is_favorite, created_at, updated_at)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)
      ON CONFLICT(id) DO UPDATE SET title = excluded.title, description = excluded.description, servings = excluded.servings,
        prep_minutes = excluded.prep_minutes, cook_minutes = excluded.cook_minutes, source = excluded.source, notes = excluded.notes,
        is_favorite = excluded.is_favorite, updated_at = excluded.updated_at
      WHERE recipes.owner_id = excluded.owner_id`).bind(
      id, ownerId, data.titre, data.description, data.portions, data.tempsPrep, data.tempsCuisson,
      data.source, data.notes, data.favori ? 1 : 0, dates.createdAt ?? maintenant, dates.updatedAt ?? maintenant,
    ),
    db.prepare('DELETE FROM ingredients WHERE recipe_id IN (SELECT id FROM recipes WHERE id = ?1 AND owner_id = ?2)').bind(id, ownerId),
    db.prepare('DELETE FROM steps WHERE recipe_id IN (SELECT id FROM recipes WHERE id = ?1 AND owner_id = ?2)').bind(id, ownerId),
    db.prepare('DELETE FROM recipe_tags WHERE recipe_id IN (SELECT id FROM recipes WHERE id = ?1 AND owner_id = ?2)').bind(id, ownerId),
    db.prepare(`INSERT INTO ingredients (recipe_id, position, quantity, unit, label)
      SELECT ?1, j.key, json_extract(j.value, '$.quantite'), json_extract(j.value, '$.unite'), json_extract(j.value, '$.nom')
      FROM json_each(?2) j WHERE ${proprietaire}`).bind(id, JSON.stringify(data.ingredients), ownerId),
    db.prepare(`INSERT INTO steps (recipe_id, position, body)
      SELECT ?1, j.key, j.value FROM json_each(?2) j WHERE ${proprietaire}`).bind(id, JSON.stringify(data.etapes), ownerId),
    db.prepare(`INSERT OR IGNORE INTO tags (id, user_id, name, name_normalized)
      SELECT json_extract(j.value, '$.id'), ?1, json_extract(j.value, '$.name'), json_extract(j.value, '$.norm')
      FROM json_each(?2) j`).bind(ownerId, tagsJson),
    db.prepare(`INSERT OR IGNORE INTO recipe_tags (recipe_id, tag_id, user_id)
      SELECT ?1, t.id, ?2 FROM tags t
      WHERE t.user_id = ?2 AND t.name_normalized IN (SELECT json_extract(j.value, '$.norm') FROM json_each(?3) j)
        AND EXISTS (SELECT 1 FROM recipes WHERE id = ?1 AND owner_id = ?2)`).bind(id, ownerId, tagsJson),
  ])
  return (resultats[0]?.meta.changes ?? 0) > 0
}

export async function changerFavori(db: D1Database, ownerId: string, id: string, favori: boolean): Promise<boolean> {
  const r = await db
    .prepare('UPDATE recipes SET is_favorite = ?, updated_at = ? WHERE id = ? AND owner_id = ?')
    .bind(favori ? 1 : 0, new Date().toISOString(), id, ownerId)
    .run()
  return r.meta.changes > 0
}

export async function supprimerRecette(db: D1Database, ownerId: string, id: string): Promise<boolean> {
  const r = await db.prepare('DELETE FROM recipes WHERE id = ? AND owner_id = ?').bind(id, ownerId).run()
  return r.meta.changes > 0
}
