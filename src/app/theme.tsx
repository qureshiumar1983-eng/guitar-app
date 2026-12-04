import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { storage, type ThemePreference } from '../storage'

interface ThemeState {
  preference: ThemePreference
  setPreference: (t: ThemePreference) => void
}

const ThemeContext = createContext<ThemeState | null>(null)

function apply(pref: ThemePreference): void {
  const dark = pref === 'dark' || (pref === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPref] = useState<ThemePreference>(
    () => (localStorage.getItem('theme') as ThemePreference | null) ?? 'system',
  )

  useEffect(() => {
    // localStorage is the fast source of truth (read before first paint).
    // Only fall back to IndexedDB when it is empty, e.g. after Safari clears it.
    if (localStorage.getItem('theme')) return
    storage()
      .settings.get()
      .then((s) => setPref(s.theme))
      .catch(() => {})
  }, [])

  useEffect(() => {
    apply(preference)
    localStorage.setItem('theme', preference) // read before first paint in index.html
    if (preference !== 'system') return
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => apply('system')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [preference])

  const setPreference = useCallback((t: ThemePreference) => {
    setPref(t)
    void storage().settings.update({ theme: t })
  }, [])

  return <ThemeContext.Provider value={{ preference, setPreference }}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeState {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme outside ThemeProvider')
  return ctx
}
