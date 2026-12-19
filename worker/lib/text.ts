/** « Épices » -> « epices » : sert à comparer les tags sans tenir compte des accents ni de la casse. */
export function normalizeTag(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
}

export async function sha256Hex(value: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Format de date des colonnes de session : « 2026-12-19 14:30:00 » (UTC), comparable à datetime('now'). */
export function sqlDate(date: Date): string {
  return date.toISOString().slice(0, 19).replace('T', ' ')
}
