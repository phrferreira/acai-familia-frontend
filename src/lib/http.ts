import { tokens } from './tokens'

export const API_URL: string = import.meta.env.VITE_API_URL ?? '/api'

export class ApiError extends Error {
  status: number
  code: string
  retryAfter?: number
  constructor(status: number, code: string, detail: string, retryAfter?: number) {
    super(detail)
    this.status = status
    this.code = code
    this.retryAfter = retryAfter
  }
}

type Auth = 'user' | 'device' | false
export type Query = Record<string, string | number | boolean | null | undefined>

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  query?: Query
  /** 'user' (padrão): Bearer do usuário com refresh automático. 'device': token do celular. */
  auth?: Auth
  signal?: AbortSignal
}

/** Chamado quando a sessão do usuário não pode mais ser renovada. */
let onSessionExpired: () => void = () => {}
export const setSessionExpiredHandler = (fn: () => void) => { onSessionExpired = fn }

export function buildUrl(path: string, query?: Query): string {
  const url = `${API_URL}${path}`
  if (!query) return url
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
  }
  const s = qs.toString()
  return s ? `${url}?${s}` : url
}

let refreshing: Promise<boolean> | null = null

/** Renovação única (single-flight): reusar um refresh antigo derruba a sessão inteira. */
function renovar(): Promise<boolean> {
  refreshing ??= (async () => {
    const refresh = tokens.refresh()
    if (!refresh) return false
    try {
      const res = await fetch(buildUrl('/auth/refresh'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refresh }),
      })
      if (!res.ok) return false
      const par = (await res.json()) as { access_token: string; refresh_token: string }
      tokens.save(par.access_token, par.refresh_token)
      return true
    } catch {
      return false
    } finally {
      setTimeout(() => { refreshing = null }, 0)
    }
  })()
  return refreshing
}

/** Renova o par de tokens (single-flight). Usado também pelo SSE ao reconectar com access vencido. */
export const renovarSessao = () => renovar()

export function authHeader(auth: Auth): Record<string, string> {
  const t = auth === 'device' ? tokens.device() : auth === 'user' ? tokens.access() : null
  return t ? { Authorization: `Bearer ${t}` } : {}
}

async function toError(res: Response): Promise<ApiError> {
  let code = 'erro_desconhecido'
  let detail = res.statusText || 'Erro inesperado'
  try {
    const body = await res.json()
    if (typeof body?.code === 'string') code = body.code
    if (typeof body?.detail === 'string') detail = body.detail
    else if (Array.isArray(body?.detail)) {
      code = 'validacao'
      const d = body.detail[0] as { loc?: unknown[]; msg?: string } | undefined
      const campo = d?.loc?.filter((x) => typeof x === 'string' && x !== 'body').join('.')
      detail = d?.msg ? `Dados inválidos${campo ? ` (${campo})` : ''}: ${d.msg}` : 'Dados inválidos'
    }
  } catch { /* corpo vazio */ }
  const ra = Number(res.headers.get('Retry-After'))
  return new ApiError(res.status, code, detail, Number.isFinite(ra) && ra > 0 ? ra : undefined)
}

async function enviar(path: string, opts: RequestOptions): Promise<Response> {
  const { method = 'GET', body, query, auth = 'user', signal } = opts

  const send = () =>
    fetch(buildUrl(path, query), {
      method,
      signal,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...authHeader(auth),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })

  let res = await send()

  if (res.status === 401 && auth === 'user' && tokens.refresh()) {
    if (await renovar()) res = await send()
    else { tokens.clear(); onSessionExpired() }
  }

  if (!res.ok) throw await toError(res)
  return res
}

export async function request<T = void>(path: string, opts: RequestOptions = {}): Promise<T> {
  const res = await enviar(path, opts)
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

/** Baixa um arquivo (CSV/PDF) com o Bearer e dispara o download no navegador. */
export async function baixarArquivo(path: string, query: Query, nomeFallback: string): Promise<void> {
  const res = await enviar(path, { query })
  const cd = res.headers.get('Content-Disposition') ?? ''
  const nome = /filename="?([^";]+)"?/i.exec(cd)?.[1]
  const url = URL.createObjectURL(await res.blob())
  const a = document.createElement('a')
  a.href = url
  a.download = nome ? decodeURIComponent(nome) : nomeFallback
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const api = {
  get: <T>(path: string, query?: Query, o?: Omit<RequestOptions, 'method' | 'query'>) =>
    request<T>(path, { ...o, query }),
  post: <T = void>(path: string, body?: unknown, o?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...o, method: 'POST', body }),
  put: <T = void>(path: string, body?: unknown, o?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...o, method: 'PUT', body }),
  patch: <T = void>(path: string, body?: unknown, o?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...o, method: 'PATCH', body }),
  delete: <T = void>(path: string, o?: Omit<RequestOptions, 'method'>) =>
    request<T>(path, { ...o, method: 'DELETE' }),
}
