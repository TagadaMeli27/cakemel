import { describe, expect, it } from 'vitest'
import { base64Url, pkceChallenge, randomToken } from '../lib/crypto'

describe('PKCE', () => {
  it('reproduit l\'exemple officiel de la RFC 7636 (annexe B)', async () => {
    const verifier = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'
    expect(await pkceChallenge(verifier)).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM')
  })
})

describe('randomToken', () => {
  it('produit 43 caractères base64url (32 octets), différents à chaque appel', () => {
    const a = randomToken()
    const b = randomToken()
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(a).not.toBe(b)
  })
})

describe('base64Url', () => {
  it('remplace + / et retire le remplissage', () => {
    expect(base64Url(new Uint8Array([251, 255, 254]))).toBe('-__-')
    expect(base64Url(new Uint8Array([1]))).toBe('AQ')
  })
})
