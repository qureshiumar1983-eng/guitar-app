import { useMemo, useRef, useState } from 'react'
import { strum } from '../../../audio/synth'
import type { Exercise, ExerciseResult } from '../../../content/types'
import { PlayIcon } from '../../../design/icons'
import { chordMidiNotes, findChord, type ChordShape } from '../../../music/chords'
import { STANDARD_TUNING } from '../../../music/tuning'
import { chordKey } from '../../../songs/chordSymbol'
import { storage } from '../../../storage'
import { ChordDiagram } from '../../chords/ChordDiagram'
import { ChordSequenceChecker, type ChordFeedback } from '../checkers'
import { useListener } from '../useListener'
import { ExerciseFrame, ListeningBadge } from './ExerciseFrame'
import { Progress } from './NotesExercise'

type Props = { exercise: Extract<Exercise, { type: 'chords' }>; onFinish: (r: ExerciseResult) => void }

const STRING_NAMES = ['low E', 'A', 'D', 'G', 'B', 'high E']

/** Which strings should sound the missing notes, e.g. "the G string". */
export function missingStringsText(chord: ChordShape, missingPcs: number[]): string {
  const strings = chord.frets
    .map((fret, i) => (fret >= 0 && missingPcs.includes((STANDARD_TUNING[i]!.midi + fret) % 12) ? STRING_NAMES[i] : null))
    .filter(Boolean)
  if (strings.length === 0) return ''
  return `Check the ${strings.join(' and ')} string${strings.length > 1 ? 's' : ''}.`
}

export function ChordsExercise({ exercise, onFinish }: Props) {
  const chords = useMemo(() => exercise.chords.map((id) => findChord(id)!), [exercise])
  const checker = useRef(new ChordSequenceChecker(chords))
  const [index, setIndex] = useState(0)
  const [feedback, setFeedback] = useState<(ChordFeedback & { forIndex: number }) | null>(null)
  const attempts = useRef(0)
  const finished = useRef(false)

  const { listening, error, start, stop, muteFor } = useListener((f) => {
    const r = checker.current.push(f)
    if (!r) return
    attempts.current++
    const tried = chords[r.matched ? r.index - 1 : r.index]
    if (tried) void storage().chordStats.record([{ chord: chordKey(tried.name), correct: r.matched }])
    setFeedback({ ...r, forIndex: r.matched ? r.index - 1 : r.index })
    setIndex(r.index)
    if (r.done && !finished.current) {
      finished.current = true
      stop()
      const score = Math.round((chords.length / attempts.current) * 100)
      window.setTimeout(() => onFinish({ score, passed: true, detail: `${chords.length} chords in ${attempts.current} strums` }), 700)
    }
  })

  const current = chords[Math.min(index, chords.length - 1)]!
  const hear = () => {
    muteFor(1800)
    void strum(chordMidiNotes(current))
  }

  let message = listening ? `Strum ${current.name} once and let it ring.` : ' '
  if (feedback) {
    if (feedback.matched) message = `Nice ${chords[feedback.forIndex]?.name}!`
    else message = `Not quite: that sounded like ${feedback.heard}. ${missingStringsText(chords[feedback.forIndex]!, feedback.missing)}`
  }

  return (
    <ExerciseFrame
      listening={listening}
      error={error}
      prompt={exercise.prompt ?? 'Strum each chord. The app moves on when it hears it.'}
      onStart={() => void start()}
      onSkip={() => onFinish({ score: 0, passed: true, detail: 'Marked as done' })}
      footer={
        <button className="btn btn-secondary btn-block" onClick={hear}>
          <PlayIcon /> Hear {current.name}
        </button>
      }
    >
      <div className="target-card">
        {listening && <ListeningBadge />}
        <div className="target-name">{current.name}</div>
        <div className="target-diagram">
          <ChordDiagram chord={current} />
        </div>
        <p className={`pitch-hint ${feedback?.matched ? 'good' : ''}`} aria-live="polite">
          {message}
        </p>
        <Progress total={chords.length} done={index} />
      </div>
    </ExerciseFrame>
  )
}
