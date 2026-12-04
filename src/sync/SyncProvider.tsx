import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { guitarDb } from '../storage'
import { ApiError, deleteAccount, health, httpTransport, loadSession, register, signIn, signOut, type Health, type Session } from './api'
import { lastSyncAt, markAllPending, resetSyncState, runSync } from './engine'
import { LOCAL_CHANGE_EVENT } from './tracking'

/** Fired after a sync changed local data, so screens can reload. */
export const REMOTE_CHANGE_EVENT = 'guitar:remote-change'

type Status = 'idle' | 'syncing' | 'error'

interface SyncState {
  session: Session | null
  server: Health | null | undefined // undefined: still checking
  status: Status
  error: string | null
  lastSync?: number
  syncNow: () => Promise<void>
  signIn: (email: string, password: string, create: boolean) => Promise<void>
  signOut: () => Promise<void>
  deleteAccount: () => Promise<void>
}

const Ctx = createContext<SyncState | null>(null)

export function SyncProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(loadSession)
  const [server, setServer] = useState<Health | null | undefined>(undefined)
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)
  const [lastSync, setLastSync] = useState<number>()
  const running = useRef<Promise<void> | null>(null)

  useEffect(() => {
    void health().then(setServer)
    void guitarDb().then(lastSyncAt).then(setLastSync)
  }, [])

  const syncNow = useCallback(async () => {
    if (!loadSession()) return
    running.current ??= (async () => {
      setStatus('syncing')
      try {
        const r = await runSync(await guitarDb(), httpTransport)
        setError(null)
        setStatus('idle')
        setLastSync(Date.now())
        if (r.changedLocally > 0) window.dispatchEvent(new Event(REMOTE_CHANGE_EVENT))
      } catch (e) {
        setStatus('error')
        setError(e instanceof Error ? e.message : 'Sync failed')
        if (e instanceof ApiError && e.status === 401) setSession(null)
      } finally {
        running.current = null
      }
    })()
    return running.current
  }, [])

  // Sync on start, a few seconds after local changes, and when the app goes to the background.
  useEffect(() => {
    if (!session) return
    void syncNow()
    let timer = 0
    const onChange = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => void syncNow(), 4000)
    }
    const onVisibility = () => void syncNow()
    window.addEventListener(LOCAL_CHANGE_EVENT, onChange)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener(LOCAL_CHANGE_EVENT, onChange)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [session, syncNow])

  const doSignIn = useCallback(
    async (email: string, password: string, create: boolean) => {
      const s = create ? await register(email, password) : await signIn(email, password)
      const db = await guitarDb()
      await resetSyncState(db)
      await markAllPending(db) // this device's data joins the account
      setSession(s)
    },
    [],
  )

  const doSignOut = useCallback(async () => {
    signOut()
    await resetSyncState(await guitarDb())
    setSession(null)
  }, [])

  const doDelete = useCallback(async () => {
    await deleteAccount()
    await resetSyncState(await guitarDb())
    setSession(null)
  }, [])

  return (
    <Ctx.Provider value={{ session, server, status, error, lastSync, syncNow, signIn: doSignIn, signOut: doSignOut, deleteAccount: doDelete }}>
      {children}
    </Ctx.Provider>
  )
}

export function useSync(): SyncState {
  const c = useContext(Ctx)
  if (!c) throw new Error('useSync outside SyncProvider')
  return c
}

/** Increments when a sync brings in changes; use as an effect dependency to reload data. */
export function useRemoteChanges(): number {
  const [n, setN] = useState(0)
  useEffect(() => {
    const on = () => setN((x) => x + 1)
    window.addEventListener(REMOTE_CHANGE_EVENT, on)
    return () => window.removeEventListener(REMOTE_CHANGE_EVENT, on)
  }, [])
  return n
}
