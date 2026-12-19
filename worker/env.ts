export interface Env {
  DB: D1Database
  ASSETS: Fetcher
  /** URL publique de l'appli (wrangler.jsonc > vars). */
  APP_ORIGIN: string
  /** Uniquement dans .dev.vars : identifiant d'un utilisateur de test, ignoré hors localhost. */
  DEV_USER_ID?: string
}

export type AppBindings = {
  Bindings: Env
  Variables: { userId: string }
}
