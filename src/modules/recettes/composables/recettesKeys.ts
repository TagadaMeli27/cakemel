// Clés du cache : invalider `all` rafraîchit la liste ET toutes les fiches.
export const recettesKeys = {
  all: ['recettes'] as const,
  liste: () => [...recettesKeys.all, 'liste'] as const,
  detail: (id: string) => [...recettesKeys.all, 'detail', id] as const,
}
