import { useEffect, useMemo, useRef, useState } from 'react'
import type { Exercise, ExerciseResult } from '../../../content/types'
import { findChord } from '../../../music/chords'
import { ChordDiagram } from '../../chords/ChordDiagram'
import { ChangeCounter } from '../checkers'
import { useListener } from '../useListener'
import { ExerciseFrame, ListeningBadge } from './ExerciseFrame'

type Props = { exercise: Extract<Exercise, { type: 'changes' }>; onFinish: (r: ExerciseResult) => void }

export function ChangesExercise({ exercise, onFinish }: Props) {
  const chords = useMemo(() => [findChord(exercise.chords[0])!, findChord(exercise.chords[1])!] as const, [exercise])
  const counter = useRef(new ChangeCounter([chords[0], chords[1]]))
  const [count, setCount] = useState(0)
  const [current, setCurrent] = useState<0 | 1 | null>(null)
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const [now, setNow] = useState(Date.now())

  const { listening, error, start, stop } = useListener((f) => {
    const which = counter.current.push(f)
    if (which !== null) {
      setCurrent(which)
      setCount(counter.current.count)
    }
  })

  const begin = async () => {
    await start()
    setEndsAt(Date.now() + exercise.seconds * 1000)
  }

  const finish = () => {
    stop()
    const c = counter.current.count
    onFinish({
      score: Math.min(100, Math.round((c / exercise.goal) * 100)),
      passed: c >= exercise.goal,
      detail: `${c} changes (goal ${exercise.goal})`,
    })
  }

  useEffect(() => {
    if (!endsAt) return
    const id = window.setInterval(() => setNow(Date.now()), 200)
    return () => window.clearInterval(id)
  }, [endsAt])

  const left = endsAt ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : exercise.seconds
  const finishRef = useRef(finish)
  finishRef.current = finish
  useEffect(() => {
    if (endsAt && left === 0) finishRef.current()
  }, [endsAt, left])

  return (
    <ExerciseFrame
      listening={listening}
      error={error}
      prompt={`Switch between ${chords[0].name} and ${chords[1].name}, one strum each time. Goal: ${exercise.goal} changes in ${exercise.seconds} seconds.`}
      onStart={() => void begin()}
      onSkip={() => onFinish({ score: 0, passed: true, detail: 'Marked as done' })}
      startLabel="Start the clock"
      footer={
        <button className="btn btn-secondary btn-block" onClick={finish}>
          Finish now
        </button>
      }
    >
      <div className="target-card">
        {listening && <ListeningBadge />}
        <div className="changes-stats">
          <div>
            <div className="big-number">{count}</div>
            <div className="muted">changes</div>
          </div>
          <div>
            <div className="big-number">{left}</div>
            <div className="muted">seconds</div>
          </div>
        </div>
        <div className="changes-pair">
          {chords.map((c, i) => (
            <div key={c.id} className={`changes-chord${current === i ? ' on' : ''}`}>
              <div className="changes-chord-name">{c.name}</div>
              <ChordDiagram chord={c} />
            </div>
          ))}
        </div>
      </div>
    </ExerciseFrame>
  )
}
