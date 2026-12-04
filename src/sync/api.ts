import type { SyncItem, SyncTransport } from './engine'

/**
 * Talks to the ASP.NET Core API. The dev server forwards /api to it, so the
 * app uses the same origin on the Mac and on the phone.
 */
const BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''

export interface Session {
  email: string
  accessToken: string
  refreshToken: string
  /** ms since epoch */
  expiresAt: number
}

const SESSION_KEY = 'guitar-session'

export function loadSession(): Session | null {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null') as Session | null
  } catch {
    return null
  }
}

function saveSession(s: Session | null) {
  if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s))
  else localStorage.removeItem(SESSION_KEY)
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

async function errorMessage(res: Response): Promise<string> {
  const body = (await res.json().catch(() => null)) as { title?: string; detail?: string; errors?: Record<string, string[]> } | null
  const details = body?.errors ? Object.values(body.errors).flat() : []
  if (details.length) return details.join(' ')
  if (res.status === 401) return 'Wrong email or password.'
  return body?.detail ?? body?.title ?? `Request failed (${res.status})`
}

export interface Health {
  ok: boolean
  youtubeSearch: boolean
}

export async function health(): Promise<Health | null> {
  try {
    const res = await fetch(`${BASE}/api/health`, { cache: 'no-store' })
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return null
    return (await res.json()) as Health
  } catch {
    return null
  }
}

async function tokenRequest(path: string, body: unknown, email: string): Promise<Session> {
  const res = await fetch(`${BASE}/api/auth/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new ApiError(await errorMessage(res), res.status)
  const t = (await res.json()) as { accessToken: string; refreshToken: string; expiresIn: number }
  const s = { email, accessToken: t.accessToken, refreshToken: t.refreshToken, expiresAt: Date.now() + t.expiresIn * 1000 }
  saveSession(s)
  return s
}

export async function register(email: string, password: string): Promise<Session> {
  const res = await fetch(`${BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (!res.ok) throw new ApiError(await errorMessage(res), res.status)
  return signIn(email, password)
}

export function signIn(email: string, password: string): Promise<Session> {
  return tokenRequest('login', { email, password }, email)
}

export function signOut(): void {
  saveSession(null)
}

let refreshing: Promise<Session | null> | null = null
async function freshSession(): Promise<Session | null> {
  const s = loadSession()
  if (!s) return null
  if (s.expiresAt - Date.now() > 60_000) return s
  refreshing ??= tokenRequest('refresh', { refreshToken: s.refreshToken }, s.email)
    .catch((e) => {
      if (e instanceof ApiError && e.status === 401) saveSession(null) // refresh token expired: sign in again
      return null
    })
    .finally(() => (refreshing = null))
  return refreshing
}

/** Authenticated fetch. Throws ApiError(401) when signed out. */
export async function authFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const s = await freshSession()
  if (!s) throw new ApiError('Signed out', 401)
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { ...init.headers, authorization: `Bearer ${s.accessToken}`, 'content-type': 'application/json' },
  })
  if (res.status === 401) {
    saveSession(null)
    throw new ApiError('Your session ended. Please sign in again.', 401)
  }
  if (!res.ok) throw new ApiError(await errorMessage(res), res.status)
  return res
}

export async function deleteAccount(): Promise<void> {
  await authFetch('/api/auth/delete-account', { method: 'POST' })
  saveSession(null)
}

export const httpTransport: SyncTransport = {
  async pull(since) {
    return (await (await authFetch(`/api/sync?since=${since}`)).json()) as { version: number; records: SyncItem[] }
  },
  async push(records) {
    return (await (await authFetch('/api/sync', { method: 'POST', body: JSON.stringify({ records }) })).json()) as { version: number }
  },
}
