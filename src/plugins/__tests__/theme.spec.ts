// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { createVuetify } from 'vuetify'
import { light } from '../theme'

const c = light.colors as Record<string, string>

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contraste = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number]
  return (x + 0.05) / (y + 0.05)
}
// Couleur `fond` recouverte d'une couche `couche` à `opacite` (rendu d'une pastille « tonal » à 12 %)
const melange = (couche: string, fond: string, opacite: number) =>
  '#' + [1, 3, 5].map((i) => Math.round(parseInt(couche.slice(i, i + 2), 16) * opacite + parseInt(fond.slice(i, i + 2), 16) * (1 - opacite)).toString(16).padStart(2, '0')).join('')

describe('thème : lisibilité (WCAG AA = 4,5:1)', () => {
  it('texte blanc sur le mauve (boutons principaux)', () => {
    expect(contraste(c.primary!, c['on-primary']!)).toBeGreaterThanOrEqual(4.5)
  })
  it('texte secondaire (brun) sur le fond et sur une pastille « tonal »', () => {
    expect(contraste(c.secondary!, c.background!)).toBeGreaterThanOrEqual(4.5)
    expect(contraste(c.secondary!, melange(c.secondary!, c.surface!, 0.12))).toBeGreaterThanOrEqual(4.5)
    expect(contraste(c.secondary!, melange(c.secondary!, c.background!, 0.12))).toBeGreaterThanOrEqual(4.5)
  })
  it('brun sur l\'abricot clair (avatars, numéros d\'étape)', () => {
    expect(contraste(c['on-tint']!, c.tint!)).toBeGreaterThanOrEqual(4.5)
  })
  it('mauve sur le fond (liens, icônes actives de la navigation)', () => {
    expect(contraste(c.primary!, c.background!)).toBeGreaterThanOrEqual(4.5)
  })
})

describe('thème : ce qui ne devait pas bouger', () => {
  it('garde les couleurs d\'état, le favori et les tags choisis', () => {
    expect([c.error, c.success, c.warning, c.info, c.favori]).toEqual(['#D6456B', '#2CB8A0', '#F58A4B', '#7A7FE0', '#E0453A'])
    expect([c.tag1, c.tag2, c.tag3, c.tag4, c.tag5]).toEqual(['#E39A2D', '#6E9B6B', '#4F86B0', '#A06CA8', '#B88A4A'])
  })
  it('force le texte blanc sur les fonds colorés', () => {
    for (const nom of ['primary', 'secondary', 'error', 'success', 'warning', 'info']) expect(c[`on-${nom}`]).toBe('#FFFFFF')
  })
})

describe('thème : rendu Vuetify', () => {
  it('produit les variables CSS attendues', () => {
    const vuetify = createVuetify({ theme: { defaultTheme: 'light', themes: { light } } })
    const css = String(vuetify.theme.styles.value)
    expect(css).toContain('--v-theme-primary: 123,45,139')
    expect(css).toContain('--v-theme-background: 255,241,227')
    expect(css).toContain('--v-theme-on-warning: 255,255,255')
    expect(css).toContain('--v-theme-tint: 255,217,184')
    expect(css).toContain('--v-theme-on-tint: 122,58,10')
    expect(css).toMatch(/--v-border-color:\s*235,\s*214,\s*198/)
    expect(css).toMatch(/--v-border-opacity:\s*1/)
  })
})
