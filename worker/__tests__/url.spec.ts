import { describe, expect, it } from 'vitest'
import { urlSuivante } from '../lib/url'

describe('urlSuivante', () => {
  it('accepte les chemins internes', () => {
    expect(urlSuivante('/')).toBe('/')
    expect(urlSuivante('/favoris')).toBe('/favoris')
    expect(urlSuivante('/recettes/abc?x=1#haut')).toBe('/recettes/abc?x=1#haut')
  })

  it.each([
    undefined,
    '',
    'recettes',
    '//evil.com',
    '//evil.com/chemin',
    '/\\evil.com',
    'https://evil.com',
    'javascript:alert(1)',
    '/ok\r\nSet-Cookie: a=b',
    '/ok\u0000',
  ])('remplace %j par la page d\'accueil', (valeur) => {
    expect(urlSuivante(valeur)).toBe('/')
  })
})
