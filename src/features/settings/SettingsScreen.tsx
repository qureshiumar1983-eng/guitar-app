import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronIcon } from '../../design/icons'
import { useSync } from '../../sync/SyncProvider'
import { ScreenHeader } from '../../app/ScreenHeader'
import { useTheme } from '../../app/theme'
import { storage, type ThemePreference } from '../../storage'

const THEMES: { id: ThemePreference; label: string }[] = [
  { id: 'system', label: 'Auto' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
]

export function SettingsScreen() {
  const { preference, setPreference } = useTheme()
  const [a4, setA4] = useState(440)
  const { session } = useSync()

  useEffect(() => {
    storage().settings.get().then((s) => setA4(s.a4)).catch(() => {})
  }, [])

  const changeA4 = (delta: number) => {
    const next = Math.min(446, Math.max(432, a4 + delta))
    setA4(next)
    void storage().settings.update({ a4: next })
  }

  return (
    <main className="screen">
      <ScreenHeader title="Settings" back />

      <section className="stack">
        <h2>Account</h2>
        <Link to="/account" className="card card-link">
          <span style={{ flex: 1, minWidth: 0 }}>
            <span className="card-title" style={{ display: 'block' }}>
              Account &amp; sync
            </span>
            <span className="muted" style={{ overflowWrap: 'anywhere' }}>
              {session ? session.email : 'Back up and use on more devices'}
            </span>
          </span>
          <span className="muted" style={{ width: 24 }}>
            <ChevronIcon />
          </span>
        </Link>
      </section>

      <section className="stack">
        <h2>Appearance</h2>
        <div className="segmented" role="group" aria-label="Theme">
          {THEMES.map((t) => (
            <button key={t.id} aria-pressed={preference === t.id} onClick={() => setPreference(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
      </section>

      <section className="stack">
        <h2>Tuner reference</h2>
        <p className="muted">Leave at 440 Hz unless you play along with a recording tuned differently.</p>
        <div className="row" style={{ justifyContent: 'center', gap: 'var(--space-5)' }}>
          <button className="icon-btn" onClick={() => changeA4(-1)} aria-label="Lower reference pitch">
            −
          </button>
          <span style={{ fontSize: 'var(--text-xl)', fontWeight: 800, minWidth: 120, textAlign: 'center' }}>A = {a4} Hz</span>
          <button className="icon-btn" onClick={() => changeA4(1)} aria-label="Raise reference pitch">
            +
          </button>
        </div>
      </section>
    </main>
  )
}
