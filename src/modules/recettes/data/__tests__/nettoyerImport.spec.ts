import { describe, expect, it } from 'vitest'
import { nettoyerPourImport } from '../nettoyerImport'
import type { Recette } from '../../domain/types'

const base: Recette = {
  id: '11111111-1111-4111-8111-111111111111',
  titre: 'Crêpes',
  description: '',
  portions: null,
  tempsPrep: null,
  tempsCuisson: null,
  source: '',
  notes: '',
  favori: false,
  tags: [],
  ingredients: [],
  etapes: [],
  createdAt: '2025-01-01T10:00:00.000Z',
  updatedAt: '2025-02-01T10:00:00.000Z',
}

describe('nettoyerPourImport', () => {
  it('garde une recette valide telle quelle, dates comprises', () => {
    expect(nettoyerPourImport(base)).toEqual(base)
  })

  it('ignore une recette dont l\'identifiant n\'est pas un UUID', () => {
    expect(nettoyerPourImport({ ...base, id: 'abc' })).toBeNull()
  })

  it('remplace un titre vide', () => {
    expect(nettoyerPourImport({ ...base, titre: '   ' })?.titre).toBe('Sans titre')
  })

  it('retire les lignes vides, dédoublonne les tags et borne les longueurs', () => {
    const r = nettoyerPourImport({
      ...base,
      tags: ['Dessert', ' Dessert ', '', 'x'.repeat(100)],
      ingredients: [
        { nom: '', quantite: 1, unite: 'g' },
        { nom: 'farine', quantite: -3, unite: 'g' },
      ],
      etapes: ['', 'Mélanger'],
    })!
    expect(r.tags).toEqual(['Dessert', 'x'.repeat(40)])
    expect(r.ingredients).toEqual([{ nom: 'farine', quantite: null, unite: 'g' }])
    expect(r.etapes).toEqual(['Mélanger'])
  })

  it('corrige les nombres hors limites et les dates invalides', () => {
    const r = nettoyerPourImport({ ...base, portions: 0, tempsPrep: 12.4, createdAt: 'pas une date', updatedAt: 'non' })!
    expect(r.portions).toBeNull()
    expect(r.tempsPrep).toBe(12)
    expect(Number.isNaN(Date.parse(r.createdAt))).toBe(false)
  })
})
