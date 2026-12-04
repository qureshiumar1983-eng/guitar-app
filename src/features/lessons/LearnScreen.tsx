import { Link, useSearchParams } from 'react-router-dom'
import { ScreenHeader } from '../../app/ScreenHeader'
import { lessonsFor } from '../../content/lessons'
import { LEVELS, type Level } from '../../content/types'
import { CheckIcon, ChevronIcon } from '../../design/icons'
import { useLessonProgress } from './useLessonProgress'
import './lessons.css'

export function LearnScreen() {
  const [params, setParams] = useSearchParams()
  const { progress, loaded, completedIn, isUnlocked, unlock, nextUp } = useLessonProgress()
  const level = (params.get('level') as Level | null) ?? nextUp?.level ?? 'beginner'
  const info = LEVELS.find((l) => l.id === level)!
  const lessons = lessonsFor(level)
  const done = completedIn(level)
  const open = isUnlocked(level)

  return (
    <main className="screen">
      <ScreenHeader title="Learn" />

      <div className="segmented" role="group" aria-label="Level">
        {LEVELS.map((l) => (
          <button key={l.id} aria-pressed={l.id === level} onClick={() => setParams({ level: l.id }, { replace: true })}>
            {l.label}
          </button>
        ))}
      </div>

      <section className="stack">
        <p className="muted">{info.blurb}</p>
        <div className="level-bar" aria-label={`${done} of ${lessons.length} lessons done`}>
          <span style={{ width: `${(done / lessons.length) * 100}%` }} />
        </div>
        <p className="muted" style={{ fontSize: 'var(--text-sm)' }}>
          {done} of {lessons.length} lessons done
        </p>
      </section>

      {loaded && !open && (
        <div className="card stack">
          <h2>Not unlocked yet</h2>
          <p className="muted">
            Finish most of the {LEVELS[LEVELS.findIndex((l) => l.id === level) - 1]!.label.toLowerCase()} lessons first, or jump ahead if you already know them.
          </p>
          <button className="btn btn-secondary" onClick={() => void unlock(level)}>
            Unlock anyway
          </button>
        </div>
      )}

      <ol className="lesson-list">
        {lessons.map((l, i) => {
          const p = progress.get(l.id)
          const isNext = nextUp?.id === l.id
          return (
            <li key={l.id}>
              <Link
                to={open ? `/learn/${l.id}` : '#'}
                className={`card lesson-card${isNext ? ' next' : ''}${open ? '' : ' locked'}`}
                aria-disabled={!open}
                onClick={(e) => !open && e.preventDefault()}
              >
                <span className={`lesson-num${p?.completed ? ' done' : ''}`}>{p?.completed ? <CheckIcon /> : i + 1}</span>
                <span className="lesson-text">
                  <span className="card-title">{l.title}</span>
                  <span className="muted">{isNext ? 'Up next · ' : ''}{l.minutes} min{p?.bestScore ? ` · best ${p.bestScore}%` : ''}</span>
                </span>
                <span className="muted chev">
                  <ChevronIcon />
                </span>
              </Link>
            </li>
          )
        })}
      </ol>
    </main>
  )
}
