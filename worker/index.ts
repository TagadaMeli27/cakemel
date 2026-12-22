import { Hono } from 'hono'
import type { AppBindings } from './env'
import { originGuard, requireUser } from './middleware/auth'
import { auth } from './routes/auth'
import { recettes } from './routes/recettes'

const app = new Hono<AppBindings>()

app.use('/api/*', originGuard)

app.get('/api/health', (c) => c.json({ ok: true }))

// Connexion Google / Discord : accessible sans être connecté
app.route('/api/auth', auth)

// Tout ce qui suit exige un utilisateur connecté.
app.use('/api/*', requireUser)

app.get('/api/me', async (c) => {
  const userId = c.get('userId')
  const [user, identites] = await c.env.DB.batch([
    c.env.DB.prepare('SELECT id, display_name, avatar_url FROM users WHERE id = ?').bind(userId),
    c.env.DB.prepare('SELECT provider FROM identities WHERE user_id = ? ORDER BY provider').bind(userId),
  ])
  const u = user?.results[0] as { id: string; display_name: string; avatar_url: string | null } | undefined
  if (!u) return c.json({ error: 'non_authentifie' }, 401)
  const fournisseurs = ((identites?.results ?? []) as { provider: string }[]).map((i) => i.provider)
  return c.json({ id: u.id, nom: u.display_name, avatar: u.avatar_url, fournisseurs })
})

app.route('/api/recettes', recettes)
// À venir : /api/auth/*, /api/tags, /api/filtres, /api/amis, /api/partages

app.notFound((c) => c.json({ error: 'introuvable' }, 404))
app.onError((err, c) => {
  console.error(err)
  return c.json({ error: 'erreur_interne' }, 500)
})

export default app
