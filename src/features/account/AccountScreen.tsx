import { useState, type FormEvent } from 'react'
import { ScreenHeader } from '../../app/ScreenHeader'
import { useSync } from '../../sync/SyncProvider'

function ago(ms?: number): string {
  if (!ms) return 'not yet'
  const s = Math.round((Date.now() - ms) / 1000)
  if (s < 45) return 'just now'
  if (s < 3600) return `${Math.round(s / 60)} min ago`
  if (s < 86400) return `${Math.round(s / 3600)} h ago`
  return new Date(ms).toLocaleDateString()
}

export function AccountScreen() {
  const sync = useSync()
  return (
    <main className="screen">
      <ScreenHeader title="Account & sync" back />
      {sync.session ? <SignedIn /> : sync.server === undefined ? <p className="muted">Checking the sync server…</p> : sync.server ? <SignInForm /> : <NoServer />}
    </main>
  )
}

function NoServer() {
  return (
    <section className="card stack">
      <h2 className="card-title">Sync server not running</h2>
      <p className="muted">
        Everything is saved on this device and works offline. To back up your progress and use it on more than one
        device, start the sync server on your Mac (see “Accounts and sync” in the README), then reopen this screen.
      </p>
    </section>
  )
}

function SignInForm() {
  const { signIn } = useSync()
  const [create, setCreate] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await signIn(email.trim(), password, create)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="stack" onSubmit={submit}>
      <p className="muted">
        {create
          ? 'Create an account to back up your lessons, songs and progress, and use them on your other devices.'
          : 'Sign in to back up and sync your lessons, songs and progress.'}
      </p>
      <label className="field">
        <span>Email</span>
        <input type="email" autoComplete="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="field">
        <span>Password</span>
        <input
          type="password"
          autoComplete={create ? 'new-password' : 'current-password'}
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {create && <small className="muted">At least 8 characters. A short phrase works well.</small>}
      </label>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      <button className="btn btn-primary btn-lg btn-block" disabled={busy}>
        {busy ? 'One moment…' : create ? 'Create account' : 'Sign in'}
      </button>
      <button type="button" className="btn btn-ghost btn-block" onClick={() => (setCreate(!create), setError(null))}>
        {create ? 'I already have an account' : 'New here? Create an account'}
      </button>
    </form>
  )
}

function SignedIn() {
  const sync = useSync()
  const [confirmDelete, setConfirmDelete] = useState(false)
  return (
    <>
      <section className="card stack">
        <div className="muted small">Signed in as</div>
        <div className="card-title" style={{ overflowWrap: 'anywhere' }}>
          {sync.session!.email}
        </div>
        <p className="muted" aria-live="polite">
          {sync.status === 'syncing' ? 'Syncing…' : sync.status === 'error' ? `Sync problem: ${sync.error}` : `Last synced ${ago(sync.lastSync)}`}
        </p>
        <button className="btn btn-primary btn-lg btn-block" disabled={sync.status === 'syncing'} onClick={() => void sync.syncNow()}>
          Sync now
        </button>
      </section>
      <p className="muted small">Changes sync automatically a few seconds after you make them. Everything keeps working offline.</p>
      <section className="stack">
        <button className="btn btn-secondary btn-block" onClick={() => void sync.signOut()}>
          Sign out
        </button>
        {confirmDelete ? (
          <div className="card stack">
            <p>Delete your account and the copy of your data on the server? This device keeps its own data.</p>
            <button className="btn btn-danger btn-block" onClick={() => void sync.deleteAccount()}>
              Yes, delete my account
            </button>
            <button className="btn btn-ghost btn-block" onClick={() => setConfirmDelete(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <button className="btn btn-ghost btn-block" onClick={() => setConfirmDelete(true)}>
            Delete account
          </button>
        )}
      </section>
    </>
  )
}
