import { Link } from 'react-router-dom'
import { CHORDS } from '../../music/chords'
import { ChevronIcon, ChordIcon, LearnIcon, SettingsIcon, SongsIcon, TunerIcon } from '../../design/icons'

function greeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

export function HomeScreen() {
  return (
    <main className="screen">
      <header className="screen-header">
        <h1>{greeting()}</h1>
        <Link to="/settings" className="icon-btn" aria-label="Settings">
          <SettingsIcon />
        </Link>
      </header>

      <section className="card hero-card stack">
        <div className="row">
          <TunerIcon />
          <h2>Tune up first</h2>
        </div>
        <p className="muted">A quick tune makes everything you play sound better.</p>
        <Link to="/tuner" className="btn btn-lg btn-block">
          Open tuner
        </Link>
      </section>

      <section className="stack" aria-label="Explore">
        <NavCard to="/chords" icon={<ChordIcon />} title="Chord library" text={`See and hear ${CHORDS.length} chords`} />
        <NavCard to="/learn" icon={<LearnIcon />} title="Lessons" text="20 lessons from first chords to improvising" />
        <NavCard to="/songs" icon={<SongsIcon />} title="Songs" text="Import charts and play along with YouTube" />
      </section>
    </main>
  )
}

function NavCard({ to, icon, title, text }: { to: string; icon: React.ReactNode; title: string; text: string }) {
  return (
    <Link to={to} className="card card-link">
      <span className="card-icon">{icon}</span>
      <span style={{ flex: 1 }}>
        <span className="card-title" style={{ display: 'block' }}>{title}</span>
        <span className="muted">{text}</span>
      </span>
      <span className="muted" style={{ width: 24 }}>
        <ChevronIcon />
      </span>
    </Link>
  )
}
