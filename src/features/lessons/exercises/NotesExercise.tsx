import { useMemo, useRef, useState } from 'react'
import { playNote } from '../../../audio/synth'
import type { Exercise, ExerciseResult } from '../../../content/types'
import { PlayIcon } from '../../../design/icons'
import { midiAt } from '../../../music/fretboard'
import { noteName, prettyNote } from '../../../music/notes'
import { NoteSequenceChecker, type NoteState } from '../checkers'
import { Fretboard } from '../Fretboard'
import { useListener } from '../useListener'
import { ExerciseFrame, ListeningBadge } from './ExerciseFrame'

type Props = { exercise: Extract<Exercise, { type: 'notes' }>; onFinish: (r: ExerciseResult) => void }

const GAP_MS = 550

export function NotesExercise({ exercise, onFinish }: Props) {
  const targets = useMemo(() => exercise.notes.map(midiAt), [exercise])
  const checker = useRef(new NoteSequenceChecker(targets, { anyOctave: exercise.anyOctave, toleranceCents: exercise.notes.some((n) => n.bend) ? 40 : 45 }))
  const [state, setState] = useState<NoteState>({ index: 0, done: false, heard: null, cents: null })
  const finished = useRef(false)

  const { listening, error, start, stop, muteFor } = useListener((f) => {
    const s = checker.current.push(f)
    setState(s)
    if (s.done && !finished.current) {
      finished.current = true
      stop()
      onFinish({ score: 100, passed: true })
    }
  })

  const hear = async () => {
    const remaining = targets.slice(state.index)
    muteFor(remaining.length * GAP_MS + 900)
    for (const [i, m] of remaining.entries()) window.setTimeout(() => void playNote(m), i * GAP_MS)
  }

  const current = exercise.notes[state.index]
  const target = targets[state.index]

  return (
    <ExerciseFrame
      listening={listening}
      error={error}
      prompt={exercise.prompt ?? 'Play each note in turn. The app moves on when it hears it.'}
      onStart={() => void start()}
      onSkip={() => onFinish({ score: 0, passed: true, detail: 'Marked as done' })}
      footer={
        <button className="btn btn-secondary btn-block" onClick={hear}>
          <PlayIcon /> Hear it
        </button>
      }
    >
      <div className="target-card">
        {listening && <ListeningBadge />}
        <div className="target-name">{target !== undefined ? prettyNote(noteName(target)) : '✓'}</div>
        {current && (
          <p className="muted">
            {exercise.anyOctave ? 'Any octave' : `String ${current.string} · ${current.fret === 0 ? 'open' : `fret ${current.fret}`}`}
            {current.bend ? ` · bend up ${current.bend === 2 ? 'a whole step' : 'a half step'}` : ''}
          </p>
        )}
        <PitchHint cents={state.cents} heard={state.heard} />
        <Progress total={targets.length} done={state.index} />
      </div>
      <Fretboard positions={exercise.notes} active={state.index} done={state.index} />
      {!listening && (
        <button className="btn btn-secondary btn-block" onClick={hear}>
          <PlayIcon /> Hear it first
        </button>
      )}
    </ExerciseFrame>
  )
}

function PitchHint({ cents, heard }: { cents: number | null; heard: number | null }) {
  if (cents === null || heard === null) return <p className="pitch-hint muted">&nbsp;</p>
  if (Math.abs(cents) <= 45) return <p className="pitch-hint good">That’s it, hold it…</p>
  if (Math.abs(cents) <= 150) return <p className="pitch-hint">{cents < 0 ? 'A little low' : 'A little high'}</p>
  return <p className="pitch-hint muted">Hearing {prettyNote(noteName(Math.round(heard)))}</p>
}

export function Progress({ total, done }: { total: number; done: number }) {
  return (
    <div className="progress-dots" aria-label={`${done} of ${total} done`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={i < done ? 'on' : i === done ? 'next' : ''} />
      ))}
    </div>
  )
}
