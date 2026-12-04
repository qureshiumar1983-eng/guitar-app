import { Link } from 'react-router-dom'
import { LESSONS } from '../../content/lessons'
import { LEVELS } from '../../content/types'
import { ChevronIcon, LearnIcon, SettingsIcon, SongsIcon, TunerIcon } from '../../design/icons'
import { useLessonProgress } from '../lessons/useLessonProgress'
import { ChordAccuracyList } from './ChordAccuracyList'
import { useDashboard } from './useDashboard'
import { WeekChart } from './WeekChart'
import './home.css'

function greeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

export function HomeScreen() {
  const lessons = useLessonProgress()
  const dash = useDashboard()
  const done = LESSONS.filter((l) => lessons.progress.get(l.id)?.completed).length
  const next = lessons.nextUp
  const lastSong = dash?.recent[0]?.song

  return (
    <main className="screen home">
      <header className="screen-header">
        <h1>{greeting()}</h1>
        <div className="row" style={{ gap: 'var(--space-1)' }}>
          <Link to="/tuner" className="icon-btn" aria-label="Tuner">
            <TunerIcon />
          </Link>
          <Link to="/settings" className="icon-btn" aria-label="Settings">
            <SettingsIcon />
          </Link>
        </div>
      </header>

      {lessons.loaded && <Hero next={next} lastSong={lastSong} firstTime={done === 0} />}

      <section className="stat-grid" aria-label="Your progress">
        <Stat value={dash ? `${dash.streak}` : '–'} unit={dash?.streak === 1 ? 'day' : 'days'} label="Streak" icon="🔥" />
        <Stat value={dash ? `${dash.weekMinutes}` : '–'} unit="min" label="This week" icon="⏱" />
        <Stat value={`${done}`} unit={`/ ${LESSONS.length}`} label="Lessons done" icon="🎓" />
        <Stat value={dash ? `${dash.songsLearned}` : '–'} unit={dash?.songsLearned === 1 ? 'song' : 'songs'} label="Learned" icon="🎸" />
      </section>

      {dash && (
        <section className="card stack">
          <h2 className="card-title">Practice, last 7 days</h2>
          {dash.weekMinutes > 0 ? (
            <WeekChart days={dash.week} />
          ) : (
            <p className="muted">No practice logged this week yet. Time in lessons and play-along counts automatically.</p>
          )}
        </section>
      )}

      {dash && (
        <section className="card stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2 className="card-title">Chord accuracy</h2>
            {dash.chords.length > 0 && <span className="muted small">weakest first</span>}
          </div>
          {dash.chords.length > 0 ? (
            <ChordAccuracyList chords={dash.chords.slice(0, 6)} />
          ) : (
            <p className="muted">Play chords in lessons, or turn on Listen during a song, and your accuracy per chord shows up here.</p>
          )}
        </section>
      )}

      {dash && dash.recent.length > 0 && (
        <section className="stack" aria-label="Recent songs">
          <h2 className="section-title">Recent songs</h2>
          {dash.recent.map(({ song, progress }) => (
            <Link key={song.id} to={`/songs/${song.id}`} className="card card-link">
              <span className="card-icon">
                <SongsIcon />
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span className="card-title" style={{ display: 'block' }}>
                  {song.chart.title}
                </span>
                <span className="muted">
                  {progress.learned ? '✓ Learned' : progress.bestAccuracy > 0 ? `Best ${progress.bestAccuracy}%` : `Played ${progress.plays}×`}
                </span>
              </span>
              <span className="muted" style={{ width: 24 }}>
                <ChevronIcon />
              </span>
            </Link>
          ))}
        </section>
      )}
    </main>
  )
}

function Hero({ next, lastSong, firstTime }: { next?: (typeof LESSONS)[number]; lastSong?: { id: string; chart: { title: string } }; firstTime: boolean }) {
  if (next) {
    const level = LEVELS.find((l) => l.id === next.level)?.label ?? ''
    return (
      <section className="card hero-card stack">
        <div className="row">
          <LearnIcon />
          <span className="hero-kicker">{firstTime ? 'Start here' : `Up next · ${level}`}</span>
        </div>
        <h2 className="hero-title">{next.title}</h2>
        <Link to={`/learn/${next.id}`} className="btn btn-lg btn-block">
          {firstTime ? 'Start first lesson' : 'Continue'}
        </Link>
      </section>
    )
  }
  return (
    <section className="card hero-card stack">
      <div className="row">
        <SongsIcon />
        <span className="hero-kicker">All lessons done</span>
      </div>
      <h2 className="hero-title">{lastSong ? lastSong.chart.title : 'Play a song'}</h2>
      <Link to={lastSong ? `/songs/${lastSong.id}/play` : '/songs'} className="btn btn-lg btn-block">
        {lastSong ? 'Play along' : 'Open songs'}
      </Link>
    </section>
  )
}

function Stat({ value, unit, label, icon }: { value: string; unit: string; label: string; icon: string }) {
  return (
    <div className="stat card">
      <div className="stat-label">
        <span aria-hidden>{icon}</span> {label}
      </div>
      <div className="stat-value">
        {value} <span className="stat-unit">{unit}</span>
      </div>
    </div>
  )
}
