/** Réponse d'erreur du Worker (statut HTTP >= 400). `code` est le champ `error` renvoyé par l'API. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string) {
    super(`${status} ${code}`)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

/** Le serveur n'a pas pu être joint (hors ligne, panne réseau). */
export class ReseauError extends Error {
  /** L'erreur d'origine renvoyée par fetch. */
  readonly origine: unknown

  constructor(origine?: unknown) {
    super('Serveur injoignable')
    this.name = 'ReseauError'
    this.origine = origine
  }
}

export interface ApiClientOptions {
  baseUrl?: string
  /** En-têtes ajoutés à chaque requête (utile pour les tests d'intégration). */
  headers?: Record<string, string>
  /** Remplace fetch (tests). Par défaut : le fetch global, lu à chaque appel. */
  fetchImpl?: typeof fetch
}

export interface ApiClient {
  get<T>(path: string): Promise<T>
  post<T>(path: string, body: unknown): Promise<T>
  put<T>(path: string, body: unknown): Promise<T>
  patch<T>(path: string, body: unknown): Promise<T>
  delete(path: string): Promise<void>
}

export function createApiClient(options: ApiClientOptions = {}): ApiClient {
  const baseUrl = options.baseUrl ?? '/api'
  const fetchImpl = options.fetchImpl ?? ((input, init) => globalThis.fetch(input, init))

  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = { ...options.headers }
    if (body !== undefined) headers['Content-Type'] = 'application/json'

    let reponse: Response
    try {
      reponse = await fetchImpl(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    } catch (cause) {
      throw new ReseauError(cause)
    }

    if (reponse.status === 204) return undefined as T
    const data: unknown = await reponse.json().catch(() => null)
    if (!reponse.ok) {
      const code = (data as { error?: string } | null)?.error ?? 'erreur'
      throw new ApiError(reponse.status, code)
    }
    return data as T
  }

  return {
    get: (path) => request('GET', path),
    post: (path, body) => request('POST', path, body),
    put: (path, body) => request('PUT', path, body),
    patch: (path, body) => request('PATCH', path, body),
    delete: (path) => request('DELETE', path),
  }
}

export const apiClient = createApiClient()

/** Message à afficher à l'utilisateur pour une erreur d'API ou de réseau. */
export function messageErreur(erreur: unknown): string {
  if (erreur instanceof ReseauError) return 'Impossible de joindre le serveur. Vérifiez votre connexion.'
  if (erreur instanceof ApiError) {
    if (erreur.status === 401) return 'Vous devez vous connecter.'
    if (erreur.status === 403) return 'Action refusée.'
    if (erreur.status === 404) return 'Introuvable.'
    if (erreur.status === 400) return 'Certaines informations sont invalides.'
    if (erreur.status === 409) return 'Cet élément existe déjà.'
  }
  return 'Une erreur est survenue. Réessayez dans un instant.'
}
