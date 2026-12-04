import { useEffect, useMemo, useRef, useState } from 'react'
import { getAudioContext } from '../../../audio/context'
import type { Exercise, ExerciseResult } from '../../../content/types'
import { findChord } from '../../../music/chords'
import { ChordDiagram } from '../../chords/ChordDiagram'
import { scoreStrums, strumTimes } from '../checkers'
import { useListener } from '../useListener'
import { ExerciseFrame, ListeningBadge } from './ExerciseFrame'

type Props = { exercise: Extract<Exercise, { type: 'strum' }>; onFinish: (r: ExerciseResult) => void }

/** Schedules a short click on the audio clock. */
function click(at: number, accent: boolean) {
  const ctx = getAudioContext()
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.frequency.value = accent ? 1500 : 1000
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(0.4, at + 0.002)
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05)
  osc.connect(g).connect(ctx.destination)
  osc.start(at)
  osc.stop(at + 0.06)
}

export function StrumExercise({ exercise, onFinish }: Props) {
  const { pattern, bpm, bars } = exercise
  const chord = findChord(exercise.chord)!
  const slotMs = 60000 / bpm / (pattern.length / 4)
  const beatMs = 60000 / bpm
  const [clickOn, setClickOn] = useState(false)
  const [startMs, setStartMs] = useState<number | null>(null)
  const [nowMs, setNowMs] = useState(0)
  const [hits, setHits] = useState<boolean[] | null>(null)
  const onsets = useRef<number[]>([])
  const raf = useRef(0)

  const expected = useMemo(() => (startMs === null ? [] : strumTimes(pattern, bpm, bars, startMs)), [startMs, pattern, bpm, bars])
  const endMs = startMs === null ? 0 : startMs + bars * 4 * beatMs

  const { listening, error, start, stop } = useListener((f) => {
    if (f.onset) onsets.current.push(f.time)
  })

  const begin = async () => {
    await start()
    const ctx = getAudioContext()
    const countIn = 4 * beatMs
    const t0 = ctx.currentTime * 1000 + countIn + 300
    onsets.current = []
    setHits(null)
    setStartMs(t0)
    if (clickOn) {
      for (let b = -4; b < bars * 4; b++) click((t0 + b * beatMs) / 1000, b % 4 === 0)
    }
    const loop = () => {
      setNowMs(getAudioContext().currentTime * 1000)
      raf.current = requestAnimationFrame(loop)
    }
    raf.current = requestAnimationFrame(loop)
  }

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  useEffect(() => {
    if (startMs === null || nowMs < endMs + 400) return
    cancelAnimationFrame(raf.current)
    stop()
    const inWindow = onsets.current.filter((t) => t > startMs - slotMs / 2 && t < endMs)
    const r = scoreStrums(expected, inWindow, slotMs)
    setHits(r.hits)
    setStartMs(null)
    const timing = Math.abs(r.offsetMs) > 40 ? ` You tend to play ${Math.abs(r.offsetMs)} ms ${r.offsetMs > 0 ? 'late' : 'early'}.` : ''
    window.setTimeout(
      () => onFinish({ score: r.score, passed: r.score >= 70, detail: `${r.hits.filter(Boolean).length} of ${expected.length} strums on time.${timing}` }),
      1200,
    )
  }, [nowMs, endMs, startMs, expected, slotMs, stop, onFinish])

  // Where are we?
  let countIn: number | null = null
  let slot = -1
  let bar = 0
  if (startMs !== null) {
    if (nowMs < startMs) countIn = Math.max(1, 4 - Math.floor((nowMs - (startMs - 4 * beatMs)) / beatMs))
    else {
      const i = Math.floor((nowMs - startMs) / slotMs)
      slot = i % pattern.length
      bar = Math.floor(i / pattern.length)
    }
  }
  const counts = pattern.length === 8 ? ['1', '&', '2', '&', '3', '&', '4', '&'] : pattern.split('').map((_, i) => String(i + 1))

  return (
    <ExerciseFrame
      listening={listening}
      error={error}
      prompt={`${bars} bars of ${chord.name} at ${bpm} BPM. Watch the highlight and strum on the arrows.`}
      onStart={() => void begin()}
      onSkip={() => onFinish({ score: 0, passed: true, detail: 'Marked as done' })}
      startLabel="Start"
    >
      <div className="target-card">
        {listening && <ListeningBadge />}
        <div className="strum-status">
          {countIn !== null ? (
            <span className="big-number count-in">{countIn}</span>
          ) : startMs !== null ? (
            <div>
              <div className="target-name">{chord.name}</div>
              <span className="muted">
                Bar {Math.min(bar + 1, bars)} of {bars}
              </span>
            </div>
          ) : (
            <div className="strum-chord">
              <div className="target-name">{chord.name}</div>
              <ChordDiagram chord={chord} />
            </div>
          )}
        </div>
        <div className="strum-pattern" style={{ gridTemplateColumns: `repeat(${pattern.length}, 1fr)` }}>
          {pattern.split('').map((c, i) => {
            const hitIndex = pattern.slice(0, i + 1).split('').filter((x) => 'DUdux'.includes(x)).length - 1
            const lastBarHit = hits ? hits[(bars - 1) * countStrums(pattern) + hitIndex] : undefined
            return (
              <div key={i} className={`strum-slot${slot === i ? ' now' : ''}`}>
                <span className={`strum-arrow ${'DUdux'.includes(c) && hits ? (lastBarHit ? 'hit' : 'miss') : ''}`}>{arrow(c)}</span>
                <span className="strum-count">{counts[i]}</span>
              </div>
            )
          })}
        </div>
        {hits && <p className="pitch-hint">{hits.filter(Boolean).length} of {hits.length} on time</p>}
      </div>
      {!listening && (
        <label className="toggle-row">
          <input type="checkbox" checked={clickOn} onChange={(e) => setClickOn(e.target.checked)} />
          <span>
            Metronome click
            <span className="muted"> (use headphones, or the mic hears it)</span>
          </span>
        </label>
      )}
    </ExerciseFrame>
  )
}

function countStrums(pattern: string): number {
  return pattern.split('').filter((c) => 'DUdux'.includes(c)).length
}

function arrow(c: string): string {
  switch (c) {
    case 'D':
    case 'd':
      return '↓'
    case 'U':
    case 'u':
      return '↑'
    case 'x':
      return '×'
    default:
      return '·'
  }
}
