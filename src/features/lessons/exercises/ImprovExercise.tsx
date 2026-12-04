import { useRef, useState } from 'react'
import type { Exercise, ExerciseResult } from '../../../content/types'
import { inScale } from '../../../music/fretboard'
import { noteName, prettyNote } from '../../../music/notes'
import { ImprovTracker } from '../checkers'
import { Fretboard } from '../Fretboard'
import { useListener } from '../useListener'
import { ExerciseFrame, ListeningBadge } from './ExerciseFrame'

type Props = { exercise: Extract<Exercise, { type: 'improv' }>; onFinish: (r: ExerciseResult) => void }

export function ImprovExercise({ exercise, onFinish }: Props) {
  const tracker = useRef(new ImprovTracker((m) => inScale(m, exercise.rootPc, exercise.scale)))
  const [recent, setRecent] = useState<{ midi: number; fits: boolean }[]>([])
  const finished = useRef(false)

  const { listening, error, start, stop } = useListener((f) => {
    const n = tracker.current.push(f)
    if (!n) return
    setRecent((r) => [...r.slice(-7), n])
    const t = tracker.current
    if (t.total >= exercise.notesNeeded && !finished.current) {
      finished.current = true
      stop()
      const score = Math.round((t.inScale / t.total) * 100)
      onFinish({ score, passed: score >= 75, detail: `${t.inScale} of ${t.total} notes in the scale` })
    }
  })

  const t = tracker.current
  return (
    <ExerciseFrame
      listening={listening}
      error={error}
      prompt={`Improvise ${exercise.notesNeeded} notes in ${exercise.scaleName}. Use the shape below.`}
      onStart={() => void start()}
      onSkip={() => onFinish({ score: 0, passed: true, detail: 'Marked as done' })}
      startLabel="Start improvising"
    >
      <div className="target-card">
        {listening && <ListeningBadge />}
        <div className="big-number">
          {t.total}
          <span className="muted" style={{ fontSize: 'var(--text-lg)' }}> / {exercise.notesNeeded}</span>
        </div>
        <div className="note-trail" aria-live="polite">
          {recent.map((n, i) => (
            <span key={i} className={`note-pill ${n.fits ? 'fits' : 'outside'}`}>
              {prettyNote(noteName(n.midi))}
            </span>
          ))}
        </div>
      </div>
      <Fretboard positions={exercise.shape} roots={[exercise.rootPc]} />
    </ExerciseFrame>
  )
}
