/** Octets -> texte base64url (sans « = »), le format attendu par OAuth/PKCE. */
export function base64Url(octets: Uint8Array): string {
  let binaire = ''
  for (const o of octets) binaire += String.fromCharCode(o)
  return btoa(binaire).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Jeton aléatoire (32 octets = 256 bits par défaut), utilisable dans une URL ou un cookie. */
export function randomToken(octets = 32): string {
  return base64Url(crypto.getRandomValues(new Uint8Array(octets)))
}

/** PKCE (RFC 7636, méthode S256) : empreinte SHA-256 du « verifier », en base64url. */
export async function pkceChallenge(verifier: string): Promise<string> {
  const empreinte = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return base64Url(new Uint8Array(empreinte))
}
