import type { Context } from 'hono'
import { getCookie } from 'hono/cookie'
import type { AppBindings } from '../env'
import { randomToken } from '../lib/crypto'
import { sha256Hex, sqlDate } from '../lib/text'

export const SESSION_COOKIE = 'cakemel_session'
export const OAUTH_COOKIE = 'cakemel_oauth'
export const DUREE_SESSION_JOURS = 30

/** Options communes des cookies : invisibles pour le JavaScript, jamais envoyés en clair (hors localhost). */
export function optionsCookie(c: Context<AppBindings>, maxAge: number, path = '/') {
  return {
    httpOnly: true,
    secure: new URL(c.req.url).protocol === 'https:',
    sameSite: 'Lax' as const, // Lax : le cookie suit le retour de Google/Discord (navigation de haut niveau)
    path,
    maxAge,
  }
}

/** Ouvre une session. On ne stocke que l'empreinte du jeton : une fuite de la base ne permet pas de se connecter. */
export async function creerSession(db: D1Database, userId: string): Promise<{ jeton: string; maxAge: number }> {
  const jeton = randomToken(32)
  const maxAge = DUREE_SESSION_JOURS * 24 * 3600
  await db.batch([
    db.prepare("DELETE FROM sessions WHERE expires_at < datetime('now')"),
    db
      .prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
      .bind(await sha256Hex(jeton), userId, sqlDate(new Date(Date.now() + maxAge * 1000))),
  ])
  return { jeton, maxAge }
}

/** Identifiant de la personne connectée d'après le cookie, ou null. */
export async function utilisateurDeSession(c: Context<AppBindings>): Promise<string | null> {
  const jeton = getCookie(c, SESSION_COOKIE)
  if (!jeton) return null
  const session = await c.env.DB.prepare(
    "SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > datetime('now')",
  )
    .bind(await sha256Hex(jeton))
    .first<{ user_id: string }>()
  return session?.user_id ?? null
}

export async function supprimerSession(db: D1Database, jeton: string): Promise<void> {
  await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256Hex(jeton)).run()
}
