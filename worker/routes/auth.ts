import { Hono } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { z } from 'zod'
import { FOURNISSEURS, fournisseurs, type Fournisseur, type FournisseurId, type ProfilExterne } from '../auth/providers'
import { OAUTH_COOKIE, SESSION_COOKIE, creerSession, optionsCookie, supprimerSession, utilisateurDeSession } from '../auth/session'
import { lierIdentite, trouverOuCreerUtilisateur } from '../db/utilisateurs'
import type { AppBindings } from '../env'
import { pkceChallenge, randomToken } from '../lib/crypto'
import { urlSuivante } from '../lib/url'
import { valider } from '../validation'

export const auth = new Hono<AppBindings>()

const paramSchema = z.object({ fournisseur: z.enum(FOURNISSEURS) })
const startQuery = z.object({ next: z.string().optional(), lier: z.string().optional() })
const callbackQuery = z.object({
  code: z.string().optional(),
  state: z.string().optional(),
  error: z.string().optional(),
})

// Ce que l'on garde 10 minutes dans un cookie entre le départ vers Google/Discord et le retour
const fluxSchema = z.object({
  state: z.string(),
  verifier: z.string(),
  fournisseur: z.enum(FOURNISSEURS),
  next: z.string(),
  lier: z.boolean(),
})
const COOKIE_PATH = '/api/auth'

const estLocal = (hote: string) => hote === 'localhost' || hote === '127.0.0.1'

/** Adresse de retour déclarée chez Google/Discord. En production : toujours APP_ORIGIN. */
function redirectUri(requete: string, appOrigin: string, fournisseur: FournisseurId): string {
  const url = new URL(requete)
  const origine = estLocal(url.hostname) ? url.origin : appOrigin
  return `${origine}/api/auth/${fournisseur}/callback`
}

async function recupererProfil(
  f: Fournisseur,
  ids: { clientId: string; clientSecret: string },
  code: string,
  verifier: string,
  uri: string,
): Promise<ProfilExterne> {
  const jeton = await fetch(f.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: uri,
      client_id: ids.clientId,
      client_secret: ids.clientSecret,
      code_verifier: verifier,
    }),
    signal: AbortSignal.timeout(8000),
  })
  if (!jeton.ok) throw new Error(`échange du code refusé (${jeton.status})`)
  const { access_token } = z.object({ access_token: z.string().min(1) }).parse(await jeton.json())

  const profil = await fetch(f.profilUrl, {
    headers: { Authorization: `Bearer ${access_token}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  })
  if (!profil.ok) throw new Error(`profil refusé (${profil.status})`)
  return f.profil(await profil.json())
}

// GET /api/auth/google/start?next=/favoris   (ou /discord/, + &lier=1 pour relier un second compte)
auth.get('/:fournisseur/start', valider('param', paramSchema), valider('query', startQuery), async (c) => {
  const { fournisseur } = c.req.valid('param')
  const { next, lier } = c.req.valid('query')
  const f = fournisseurs[fournisseur]
  const ids = f.identifiants(c.env)
  if (!ids) return c.redirect('/connexion?erreur=non_configure')
  if (lier && !(await utilisateurDeSession(c))) return c.redirect('/connexion?erreur=session')

  const state = randomToken()
  const verifier = randomToken()
  setCookie(
    c,
    OAUTH_COOKIE,
    JSON.stringify({ state, verifier, fournisseur, next: urlSuivante(next), lier: Boolean(lier) }),
    optionsCookie(c, 600, COOKIE_PATH),
  )

  const url = new URL(f.authorizeUrl)
  url.search = new URLSearchParams({
    client_id: ids.clientId,
    redirect_uri: redirectUri(c.req.url, c.env.APP_ORIGIN, fournisseur),
    response_type: 'code',
    scope: f.scope,
    state,
    code_challenge: await pkceChallenge(verifier),
    code_challenge_method: 'S256',
    ...f.extra,
  }).toString()
  return c.redirect(url.toString())
})

// GET /api/auth/google/callback?code=...&state=...  : retour de Google/Discord
auth.get('/:fournisseur/callback', valider('param', paramSchema), valider('query', callbackQuery), async (c) => {
  const { fournisseur } = c.req.valid('param')
  const { code, state, error } = c.req.valid('query')

  // Le cookie ne sert qu'une fois
  const brut = getCookie(c, OAUTH_COOKIE)
  deleteCookie(c, OAUTH_COOKIE, { path: COOKIE_PATH })
  if (error) return c.redirect(`/connexion?erreur=${error === 'access_denied' ? 'refuse' : 'fournisseur'}`)

  let flux: z.infer<typeof fluxSchema> | undefined
  try {
    flux = brut ? fluxSchema.parse(JSON.parse(brut)) : undefined
  } catch {
    flux = undefined
  }
  if (!flux || flux.fournisseur !== fournisseur || !code || state !== flux.state) {
    return c.redirect('/connexion?erreur=etat')
  }

  const f = fournisseurs[fournisseur]
  const ids = f.identifiants(c.env)
  if (!ids) return c.redirect('/connexion?erreur=non_configure')

  let profil: ProfilExterne
  try {
    profil = await recupererProfil(f, ids, code, flux.verifier, redirectUri(c.req.url, c.env.APP_ORIGIN, fournisseur))
  } catch (e) {
    console.error('connexion', fournisseur, e instanceof Error ? e.message : e)
    return c.redirect('/connexion?erreur=fournisseur')
  }

  // Relier un second compte à la personne déjà connectée
  if (flux.lier) {
    const userId = await utilisateurDeSession(c)
    if (!userId) return c.redirect('/connexion?erreur=session')
    const resultat = await lierIdentite(c.env.DB, userId, fournisseur, profil)
    const separateur = flux.next.includes('?') ? '&' : '?'
    return c.redirect(`${flux.next}${separateur}lien=${resultat}`)
  }

  const userId = await trouverOuCreerUtilisateur(c.env.DB, fournisseur, profil)
  const { jeton, maxAge } = await creerSession(c.env.DB, userId)
  setCookie(c, SESSION_COOKIE, jeton, optionsCookie(c, maxAge))
  return c.redirect(flux.next)
})

// POST /api/auth/logout
auth.post('/logout', async (c) => {
  const jeton = getCookie(c, SESSION_COOKIE)
  if (jeton) await supprimerSession(c.env.DB, jeton)
  deleteCookie(c, SESSION_COOKIE, { path: '/' })
  return c.body(null, 204)
})
