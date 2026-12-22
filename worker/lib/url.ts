/**
 * Adresse où renvoyer la personne après sa connexion. On n'accepte qu'un chemin interne :
 * « /recettes/abc » passe, mais « //site.com », « https://site.com » ou « /\site.com »
 * sont remplacés par « / » (sinon la page de connexion servirait à rediriger vers un autre site).
 */
export function urlSuivante(brut: string | undefined): string {
  if (!brut || !brut.startsWith('/')) return '/'
  if (brut.startsWith('//') || brut.startsWith('/\\')) return '/'
  for (const caractere of brut) {
    const code = caractere.charCodeAt(0)
    if (code < 32 || code === 127) return '/' // retour à la ligne, tabulation... : injection d'en-tête possible
  }
  return brut
}
