import type { FournisseurId, ProfilExterne } from '../auth/providers'

/**
 * Retrouve la personne liée à ce compte Google/Discord, ou la crée à la première connexion.
 * On ne rapproche jamais deux comptes d'après l'adresse e-mail : ce serait une porte d'entrée
 * pour usurper un compte. Relier Google et Discord se fait volontairement, une fois connecté.
 */
export async function trouverOuCreerUtilisateur(
  db: D1Database,
  fournisseur: FournisseurId,
  profil: ProfilExterne,
): Promise<string> {
  const chercher = () =>
    db
      .prepare('SELECT user_id FROM identities WHERE provider = ? AND provider_user_id = ?')
      .bind(fournisseur, profil.id)
      .first<{ user_id: string }>()

  const existant = await chercher()
  if (existant) return existant.user_id

  const userId = crypto.randomUUID()
  try {
    await db.batch([
      db.prepare('INSERT INTO users (id, display_name, avatar_url) VALUES (?, ?, ?)').bind(userId, profil.nom, profil.avatar),
      db
        .prepare('INSERT INTO identities (user_id, provider, provider_user_id, email) VALUES (?, ?, ?, ?)')
        .bind(userId, fournisseur, profil.id, profil.email),
    ])
    return userId
  } catch (erreur) {
    // Deux premières connexions simultanées : l'autre a gagné (le lot est annulé en entier), on reprend son compte.
    const gagnant = await chercher()
    if (gagnant) return gagnant.user_id
    throw erreur
  }
}

export type ResultatLien = 'ok' | 'deja_lie'

/** Relie un compte Google/Discord à une personne déjà connectée. */
export async function lierIdentite(
  db: D1Database,
  userId: string,
  fournisseur: FournisseurId,
  profil: ProfilExterne,
): Promise<ResultatLien> {
  const existant = await db
    .prepare('SELECT user_id FROM identities WHERE provider = ? AND provider_user_id = ?')
    .bind(fournisseur, profil.id)
    .first<{ user_id: string }>()
  if (existant) return existant.user_id === userId ? 'ok' : 'deja_lie'

  try {
    await db
      .prepare('INSERT INTO identities (user_id, provider, provider_user_id, email) VALUES (?, ?, ?, ?)')
      .bind(userId, fournisseur, profil.id, profil.email)
      .run()
    return 'ok'
  } catch {
    return 'deja_lie' // pris entre-temps par quelqu'un d'autre
  }
}
