import { describe, expect, it } from 'vitest'
import { fournisseurs } from '../auth/providers'

describe('profil Google', () => {
  const g = fournisseurs.google
  it('lit un profil complet', () => {
    expect(g.profil({ sub: '123', name: 'Mélina', picture: 'https://lh3.googleusercontent.com/a', email: 'm@exemple.fr', email_verified: true })).toEqual({
      id: '123', nom: 'Mélina', email: 'm@exemple.fr', avatar: 'https://lh3.googleusercontent.com/a',
    })
  })
  it('ignore une adresse non vérifiée', () => {
    expect(g.profil({ sub: '1', name: 'A', email: 'a@exemple.fr', email_verified: false }).email).toBeNull()
    expect(g.profil({ sub: '1', name: 'A', email: 'a@exemple.fr' }).email).toBeNull()
  })
  it('trouve un nom de secours', () => {
    expect(g.profil({ sub: '1', email: 'jean.dupont@exemple.fr', email_verified: true }).nom).toBe('jean.dupont')
    expect(g.profil({ sub: '1' }).nom).toBe('Utilisateur')
  })
  it('refuse une réponse sans identifiant', () => {
    expect(() => g.profil({ name: 'x' })).toThrow(/invalid|expected/i)
    expect(() => g.profil(null)).toThrow(/invalid|expected/i)
  })
})

describe('profil Discord', () => {
  const d = fournisseurs.discord
  it('construit l\'adresse de l\'avatar (png, ou gif pour un avatar animé)', () => {
    expect(d.profil({ id: '42', username: 'meli', avatar: 'abc' }).avatar).toBe('https://cdn.discordapp.com/avatars/42/abc.png')
    expect(d.profil({ id: '42', username: 'meli', avatar: 'a_abc' }).avatar).toBe('https://cdn.discordapp.com/avatars/42/a_abc.gif')
    expect(d.profil({ id: '42', username: 'meli', avatar: null }).avatar).toBeNull()
  })
  it('préfère le nom affiché au nom d\'utilisateur', () => {
    expect(d.profil({ id: '1', username: 'meli27', global_name: 'Mélina' }).nom).toBe('Mélina')
    expect(d.profil({ id: '1', username: 'meli27', global_name: null }).nom).toBe('meli27')
  })
  it('garde l\'adresse seulement si Discord la dit vérifiée', () => {
    expect(d.profil({ id: '1', username: 'u', email: 'a@exemple.fr', verified: true }).email).toBe('a@exemple.fr')
    expect(d.profil({ id: '1', username: 'u', email: 'a@exemple.fr', verified: false }).email).toBeNull()
  })
})

describe('identifiants', () => {
  it('sont absents tant que les secrets ne sont pas posés', () => {
    expect(fournisseurs.google.identifiants({})).toBeNull()
    expect(fournisseurs.google.identifiants({ GOOGLE_CLIENT_ID: 'x' })).toBeNull()
    expect(fournisseurs.discord.identifiants({ DISCORD_CLIENT_ID: 'x', DISCORD_CLIENT_SECRET: 'y' })).toEqual({ clientId: 'x', clientSecret: 'y' })
  })
})
