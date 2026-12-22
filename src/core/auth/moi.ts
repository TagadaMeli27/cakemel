import { apiClient } from '@/core/api/client'

export type FournisseurId = 'google' | 'discord'

/** La personne connectée, telle que la décrit GET /api/me. */
export interface Moi {
  id: string
  nom: string
  avatar: string | null
  fournisseurs: FournisseurId[]
}

export const moiKey = ['moi'] as const

export const fetchMoi = () => apiClient.get<Moi>('/me')

export const NOMS_FOURNISSEURS: Record<FournisseurId, string> = { google: 'Google', discord: 'Discord' }
