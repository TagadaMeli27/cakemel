import type { Recette } from '../domain/types'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

const texte = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const entier = (v: unknown, min: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) && Math.round(v) >= min ? Math.round(v) : null
const date = (v: unknown): string | undefined => {
  const d = typeof v === 'string' ? new Date(v) : undefined
  return d && !Number.isNaN(d.getTime()) ? d.toISOString() : undefined
}

/**
 * Prépare une recette locale pour l'import : le serveur refuse les données hors limites
 * (titre vide, texte trop long...), alors qu'une ancienne recette locale peut en contenir.
 * On corrige plutôt que de bloquer tout le lot. Renvoie null si la recette est inutilisable.
 */
export function nettoyerPourImport(r: Recette): Recette | null {
  if (typeof r.id !== 'string' || !UUID.test(r.id)) return null

  const now = new Date().toISOString()
  const tags = [...new Set((r.tags ?? []).map((t) => texte(t, 40)).filter(Boolean))].slice(0, 30)

  return {
    id: r.id,
    titre: texte(r.titre, 200) || 'Sans titre',
    description: texte(r.description, 5000),
    portions: entier(r.portions, 1),
    tempsPrep: entier(r.tempsPrep, 0),
    tempsCuisson: entier(r.tempsCuisson, 0),
    source: texte(r.source, 500),
    notes: texte(r.notes, 5000),
    favori: r.favori === true,
    tags,
    ingredients: (r.ingredients ?? [])
      .map((i) => ({
        nom: texte(i.nom, 200),
        quantite: typeof i.quantite === 'number' && i.quantite >= 0 ? i.quantite : null,
        unite: texte(i.unite, 30),
      }))
      .filter((i) => i.nom !== '')
      .slice(0, 100),
    etapes: (r.etapes ?? []).map((e) => texte(e, 5000)).filter(Boolean).slice(0, 100),
    createdAt: date(r.createdAt) ?? now,
    updatedAt: date(r.updatedAt) ?? date(r.createdAt) ?? now,
  }
}
