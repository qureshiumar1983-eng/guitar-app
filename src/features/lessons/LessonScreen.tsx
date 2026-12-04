import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ScreenHeader } from '../../app/ScreenHeader'
import { strum } from '../../audio/synth'
import { findLesson, nextLesson } from '../../content/lessons'
import type { ExerciseResult, Lesson } from '../../content/types'
import { chordMidiNotes, findChord } from '../../music/chords'
import { storage } from '../../storage'
import { usePracticeTimer } from '../../progress/usePracticeTimer'
import { ChordDiagram } from '../chords/ChordDiagram'
import { Fretboard } from './Fretboard'
import { ChangesExercise } from './exercises/ChangesExercise'
import { ChordsExercise } from './exercises/ChordsExercise'
import { ImprovExercise } from './exercises/ImprovExercise'
import { NotesExercise } from './exercises/NotesExercise'
import { StrumExercise } from './exercises/StrumExercise'
import '../chords/chords.css'
import './lessons.css'

export function LessonScreen() {
  const { id = '' } = useParams()
  const lesson = findLesson(id)
  if (!lesson) {
    return (
      <main className="screen">
        <ScreenHeader title="Lesson" back />
        <p className="empty muted">
          Lesson not found. <Link to="/learn">All lessons</Link>
        </p>
      </main>
    )
  }
  // key: reset all state when moving to the next lesson
  return <LessonFlow key={lesson.id} lesson={lesson} />
}

function LessonFlow({ lesson }: { lesson: Lesson }) {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<ExerciseResult | null>(null)
  const exerciseStep = lesson.steps.length
  const next = nextLesson(lesson.id)
  usePracticeTimer(true)

  const finish = useCallback(
    (r: ExerciseResult) => {
      setResult(r)
      void storage().lessons.recordAttempt(lesson.id, r.score, r.passed)
    },
    [lesson.id],
  )

  const total = lesson.steps.length + 1
  return (
    <main className="screen lesson">
      <ScreenHeader title={lesson.title} back />
      <div className="step-dots" aria-label={`Step ${Math.min(step, exerciseStep) + 1} of ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i <= step ? 'on' : ''} />
        ))}
      </div>

      {step < exerciseStep && <StepView lesson={lesson} index={step} onNext={() => setStep(step + 1)} />}

      {step === exerciseStep && !result && (
        <ExerciseView key={attempt} lesson={lesson} onFinish={finish} />
      )}

      {result && (
        <div className="result stack">
          <div className={`result-ring ${result.passed ? 'pass' : 'retry'}`}>
            {result.detail === 'Marked as done' ? '✓' : `${result.score}%`}
          </div>
          <h2 style={{ textAlign: 'center' }}>{result.passed ? cheer(result.score) : 'Nearly there, have another go'}</h2>
          {result.detail && <p className="muted" style={{ textAlign: 'center' }}>{result.detail}</p>}
          <div className="sticky-action stack">
            {result.passed && next ? (
              <button className="btn btn-primary btn-block btn-lg" onClick={() => navigate(`/learn/${next.id}`, { replace: true })}>
                Next: {next.title}
              </button>
            ) : result.passed ? (
              <Link to="/learn" className="btn btn-primary btn-block btn-lg">
                Back to lessons
              </Link>
            ) : null}
            <button
              className={`btn btn-block ${result.passed ? 'btn-secondary' : 'btn-primary btn-lg'}`}
              onClick={() => {
                setResult(null)
                setAttempt((a) => a + 1)
              }}
            >
              Try again
            </button>
          </div>
        </div>
      )}
    </main>
  )
}

function cheer(score: number): string {
  if (score >= 95) return 'Brilliant!'
  if (score >= 80) return 'Great work!'
  return 'Lesson complete!'
}

function StepView({ lesson, index, onNext }: { lesson: Lesson; index: number; onNext: () => void }) {
  const s = lesson.steps[index]!
  const last = index === lesson.steps.length - 1
  return (
    <>
      <section className="stack step">
        <h2>{s.title}</h2>
        {s.text.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        {s.chords && (
          <div className="step-chords">
            {s.chords.map((id) => {
              const c = findChord(id)!
              return (
                <button key={id} className="chord-card" onClick={() => void strum(chordMidiNotes(c))} aria-label={`Hear ${c.name}`}>
                  <span className="chord-card-name">{c.name}</span>
                  <ChordDiagram chord={c} />
                </button>
              )
            })}
          </div>
        )}
        {s.chords && <p className="muted" style={{ fontSize: 'var(--text-sm)' }}>Tap a chord to hear it.</p>}
        {s.fretboard && <Fretboard positions={s.fretboard.positions} roots={s.fretboard.roots} />}
        {s.tip && <p className="notice">{s.tip}</p>}
      </section>
      <div className="sticky-action">
        <button className="btn btn-primary btn-block btn-lg" onClick={onNext}>
          {last ? 'Try it' : 'Next'}
        </button>
      </div>
    </>
  )
}

function ExerciseView({ lesson, onFinish }: { lesson: Lesson; onFinish: (r: ExerciseResult) => void }) {
  const ex = lesson.exercise
  switch (ex.type) {
    case 'notes':
      return <NotesExercise exercise={ex} onFinish={onFinish} />
    case 'chords':
      return <ChordsExercise exercise={ex} onFinish={onFinish} />
    case 'changes':
      return <ChangesExercise exercise={ex} onFinish={onFinish} />
    case 'strum':
      return <StrumExercise exercise={ex} onFinish={onFinish} />
    case 'improv':
      return <ImprovExercise exercise={ex} onFinish={onFinish} />
  }
}
