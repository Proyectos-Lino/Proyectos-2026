interface Problem { detail?: string; fields?: Record<string, string> }
interface Csrf { headerName: string; token: string }

export class ApiError extends Error {
  constructor(readonly status: number, message: string, readonly fields?: Record<string, string>,
    readonly retryAfter?: number) {
    super(message)
  }
}

let csrf: Promise<Csrf> | undefined

export function resetCsrf() { csrf = undefined }

async function csrfToken(): Promise<Csrf> {
  csrf ??= fetch('/api/csrf', { credentials: 'same-origin', signal: AbortSignal.timeout(5000) })
    .then(async response => {
      if (!response.ok) throw await responseError(response)
      return response.json() as Promise<Csrf>
    })
    .catch(error => { resetCsrf(); throw error })
  return csrf
}

export async function api<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const response = await request(path, init, retry)
  if (response.status === 204) return undefined as T
  return await response.json() as T
}

export async function apiFile(path: string) {
  const response = await request(path, { signal: AbortSignal.timeout(60_000) }, false)
  return await response.blob()
}

async function request(path: string, init: RequestInit, retry: boolean): Promise<Response> {
  const headers = new Headers(init.headers)
  if (init.body && !(init.body instanceof FormData) && !(init.body instanceof URLSearchParams)) {
    headers.set('Content-Type', 'application/json')
  }
  const write = init.method && init.method !== 'GET'
  if (write) {
    const token = await csrfToken()
    headers.set(token.headerName, token.token)
  }
  const response = await fetch('/api' + path, { ...init, headers, credentials: 'same-origin' })
  if (response.status === 403 && write && retry) {
    resetCsrf()
    return request(path, init, false)
  }
  if (!response.ok) throw await responseError(response)
  return response
}

async function responseError(response: Response) {
  const retryAfter = Number(response.headers.get('Retry-After'))
  if (response.status === 429 || response.status >= 500) {
    return new ApiError(response.status, 'El portal no pudo responder en este momento. Inténtalo de nuevo en unos instantes.',
      undefined, retryAfter > 0 && Number.isFinite(retryAfter) ? retryAfter : undefined)
  }
  const problem: Problem = await response.json().catch(() => ({}))
  const defaults: Record<number, string> = {
    401: 'Revisa tus credenciales o vuelve a iniciar sesión.',
    403: 'Tu sesión ya no es válida. Vuelve a iniciar sesión.',
    413: 'El archivo supera el tamaño permitido.',
  }
  return new ApiError(response.status, problem.detail ?? defaults[response.status] ?? 'No se pudo completar la operación. Inténtalo nuevamente.', problem.fields)
}

export function canRetry(error: unknown) {
  return error instanceof TypeError || (error instanceof DOMException && error.name === 'TimeoutError')
    || (error instanceof ApiError && (error.status === 429 || error.status >= 500))
}

export function message(error: unknown) {
  return error instanceof ApiError ? error.message : 'No se pudo conectar con el portal. Inténtalo nuevamente.'
}

export function query(parameters: Record<string, string | number | undefined>) {
  const values = new URLSearchParams()
  Object.entries(parameters).forEach(([key, value]) => {
    if (value !== undefined && value !== '') values.set(key, String(value))
  })
  return '?' + values.toString()
}
