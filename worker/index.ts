import { Hono } from 'hono'
import type { AppBindings } from './env'
import { originGuard, requireUser } from './middleware/auth'
import { recettes } from './routes/recettes'

const app = new Hono<AppBindings>()

app.use('/api/*', originGuard)

app.get('/api/health', (c) => c.json({ ok: true }))

// Tout ce qui suit exige un utilisateur connecté.
app.use('/api/*', requireUser)

app.get('/api/me', async (c) => {
  const user = await c.env.DB.prepare('SELECT id, display_name, avatar_url FROM users WHERE id = ?')
    .bind(c.get('userId'))
    .first<{ id: string; display_name: string; avatar_url: string | null }>()
  return c.json({ id: user?.id, nom: user?.display_name, avatar: user?.avatar_url })
})

app.route('/api/recettes', recettes)
// À venir : /api/auth/*, /api/tags, /api/filtres, /api/amis, /api/partages

app.notFound((c) => c.json({ error: 'introuvable' }, 404))
app.onError((err, c) => {
  console.error(err)
  return c.json({ error: 'erreur_interne' }, 500)
})

export default app
