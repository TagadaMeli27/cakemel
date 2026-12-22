import { defineMiddleware } from 'hono/handler'
import type { AppBindings } from '../env'
import { utilisateurDeSession } from '../auth/session'

const estLocal = (hote: string) => hote === 'localhost' || hote === '127.0.0.1'

/**
 * Protection contre les requêtes venues d'un autre site (CSRF) : toute requête qui modifie
 * des données doit venir de l'appli elle-même. Le cookie SameSite=Lax ajoute une seconde barrière.
 */
export const originGuard = defineMiddleware<AppBindings>(async (c, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) return next()
  const origin = c.req.header('Origin')
  let autorise = false
  if (origin) {
    try {
      const hoteOrigine = new URL(origin).hostname
      const hoteRequete = new URL(c.req.url).hostname
      autorise = origin === c.env.APP_ORIGIN || (estLocal(hoteOrigine) && estLocal(hoteRequete))
    } catch {
      autorise = false
    }
  }
  if (!autorise) return c.json({ error: 'origine_refusee' }, 403)
  return next()
})

/** Retrouve l'utilisateur connecté à partir du cookie de session. */
export const requireUser = defineMiddleware<AppBindings>(async (c, next) => {
  // Développement local uniquement : utilisateur de test défini dans .dev.vars
  const devId = c.env.DEV_USER_ID
  if (devId && estLocal(new URL(c.req.url).hostname)) {
    await c.env.DB.prepare(
      "INSERT OR IGNORE INTO users (id, display_name) VALUES (?, 'Utilisateur de test')",
    )
      .bind(devId)
      .run()
    c.set('userId', devId)
    return next()
  }

  const userId = await utilisateurDeSession(c)
  if (!userId) return c.json({ error: 'non_authentifie' }, 401)

  c.set('userId', userId)
  return next()
})
