import { z } from 'zod'

export const FOURNISSEURS = ['google', 'discord'] as const
export type FournisseurId = (typeof FOURNISSEURS)[number]

/** Secrets OAuth, posés avec `wrangler secret put` (ou dans .dev.vars en local). */
export interface SecretsOAuth {
  GOOGLE_CLIENT_ID?: string
  GOOGLE_CLIENT_SECRET?: string
  DISCORD_CLIENT_ID?: string
  DISCORD_CLIENT_SECRET?: string
}

/** Ce que l'on retient d'un compte Google ou Discord : le strict nécessaire. */
export interface ProfilExterne {
  id: string
  nom: string
  /** Seulement si le fournisseur certifie que l'adresse est vérifiée. */
  email: string | null
  avatar: string | null
}

export interface Fournisseur {
  authorizeUrl: string
  tokenUrl: string
  profilUrl: string
  scope: string
  /** Paramètres supplémentaires de la demande d'autorisation. */
  extra: Record<string, string>
  identifiants(env: SecretsOAuth): { clientId: string; clientSecret: string } | null
  /** Lève une erreur si la réponse n'a pas la forme attendue. */
  profil(donnees: unknown): ProfilExterne
}

const googleSchema = z.object({
  sub: z.string().min(1),
  name: z.string().optional(),
  picture: z.url().optional(),
  email: z.string().optional(),
  email_verified: z.boolean().optional(),
})

const discordSchema = z.object({
  id: z.string().min(1),
  username: z.string(),
  global_name: z.string().nullish(),
  avatar: z.string().nullish(),
  email: z.string().nullish(),
  verified: z.boolean().optional(),
})

const paire = (id?: string, secret?: string) => (id && secret ? { clientId: id, clientSecret: secret } : null)

export const fournisseurs: Record<FournisseurId, Fournisseur> = {
  google: {
    authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    profilUrl: 'https://openidconnect.googleapis.com/v1/userinfo',
    scope: 'openid profile email',
    extra: { prompt: 'select_account' },
    identifiants: (env) => paire(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET),
    profil(donnees) {
      const g = googleSchema.parse(donnees)
      return {
        id: g.sub,
        nom: g.name?.trim() || g.email?.split('@')[0] || 'Utilisateur',
        email: g.email_verified === true ? (g.email ?? null) : null,
        avatar: g.picture ?? null,
      }
    },
  },
  discord: {
    authorizeUrl: 'https://discord.com/oauth2/authorize',
    tokenUrl: 'https://discord.com/api/oauth2/token',
    profilUrl: 'https://discord.com/api/users/@me',
    scope: 'identify email',
    extra: {},
    identifiants: (env) => paire(env.DISCORD_CLIENT_ID, env.DISCORD_CLIENT_SECRET),
    profil(donnees) {
      const d = discordSchema.parse(donnees)
      const extension = d.avatar?.startsWith('a_') ? 'gif' : 'png'
      return {
        id: d.id,
        nom: d.global_name?.trim() || d.username,
        email: d.verified === true ? (d.email ?? null) : null,
        avatar: d.avatar ? `https://cdn.discordapp.com/avatars/${d.id}/${d.avatar}.${extension}` : null,
      }
    },
  },
}
