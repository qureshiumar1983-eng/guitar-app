import { describe, expect, it } from 'vitest'
import { chordTemplate } from '../../audio/chroma'
import { findChord } from '../../music/chords'
import { midiToFreq } from '../../music/notes'
import { inScale, SCALES } from '../../music/fretboard'
import { ChangeCounter, ChordSequenceChecker, ImprovTracker, NoteSequenceChecker, scoreStrums, strumTimes } from './checkers'

const silent = new Float32Array(12)
const frame = (time: number, o: { midi?: number; chroma?: Float32Array; onset?: boolean } = {}) => ({
  time,
  level: 0.1,
  onset: !!o.onset,
  pitch: o.midi !== undefined ? { freq: midiToFreq(o.midi), clarity: 0.95, rms: 0.1 } : null,
  chroma: o.chroma ?? silent,
})

describe('NoteSequenceChecker', () => {
  it('advances after a held, in-tune note', () => {
    const c = new NoteSequenceChecker([40, 45])
    let s = c.push(frame(0, { midi: 40.1 }))
    expect(s.index).toBe(0)
    for (let t = 16; t <= 200; t += 16) s = c.push(frame(t, { midi: 40.1 }))
    expect(s.index).toBe(1)
  })

  it('rejects the wrong note and accepts any octave when asked', () => {
    const strict = new NoteSequenceChecker([45])
    const loose = new NoteSequenceChecker([45], { anyOctave: true })
    let a, b
    for (let t = 0; t <= 300; t += 16) {
      a = strict.push(frame(t, { midi: 57 }))
      b = loose.push(frame(t, { midi: 57 }))
    }
    expect(a!.index).toBe(0)
    expect(b!.done).toBe(true)
  })
})

function strum(checker: { push: (f: ReturnType<typeof frame>) => unknown }, chordId: string, t0: number) {
  const chroma = chordTemplate(findChord(chordId)!)
  const out: unknown[] = []
  for (let t = t0; t < t0 + 500; t += 16) out.push(checker.push(frame(t, { chroma, onset: t === t0 })))
  return out.filter(Boolean)
}

describe('ChordSequenceChecker', () => {
  it('moves on only when the right chord is strummed', () => {
    const c = new ChordSequenceChecker([findChord('em')!, findChord('am')!])
    expect(strum(c, 'c', 0)).toEqual([expect.objectContaining({ matched: false, index: 0 })])
    expect(strum(c, 'em', 1000)).toEqual([expect.objectContaining({ matched: true, index: 1 })])
    expect(strum(c, 'am', 2000)).toEqual([expect.objectContaining({ matched: true, done: true })])
  })
})

describe('ChangeCounter', () => {
  it('counts switches between the two chords only', () => {
    const c = new ChangeCounter([findChord('g')!, findChord('c')!])
    ;['g', 'c', 'c', 'g', 'c'].forEach((id, i) => strum(c, id, i * 1000))
    expect(c.count).toBe(3)
  })
})

describe('strum scoring', () => {
  const times = strumTimes('D.DU.UDU', 60, 2, 0)

  it('lays out the pattern', () => {
    expect(times.slice(0, 5)).toEqual([0, 1000, 1500, 2500, 3000])
    expect(times).toHaveLength(12)
  })

  it('forgives a constant delay but not sloppy timing', () => {
    const late = scoreStrums(times, times.map((t) => t + 70), 500)
    expect(late.score).toBe(100)
    expect(late.offsetMs).toBe(70)
    const sloppy = scoreStrums(times, times.map((t, i) => t + (i % 2 ? 160 : -160)), 500)
    expect(sloppy.score).toBeLessThan(50)
  })

  it('penalises missing and extra strums', () => {
    const missing = scoreStrums(times, times.slice(0, 6), 500)
    expect(missing.score).toBe(50)
    const extra = scoreStrums(times, [...times, 250, 750, 1250], 500)
    expect(extra.score).toBeLessThan(100)
  })
})

describe('ImprovTracker', () => {
  it('counts distinct notes and whether they fit the scale', () => {
    const t = new ImprovTracker((m) => inScale(m, 9, SCALES.minorPentatonic))
    const play = (midi: number, t0: number) => {
      for (let x = t0; x < t0 + 200; x += 16) t.push(frame(x, { midi, onset: x === t0 }))
    }
    play(57, 0) // A
    play(60, 300) // C
    play(61, 600) // C#: not in A minor pentatonic
    play(61, 900) // repeated pick counts again
    expect(t.inScale).toBe(2)
    expect(t.outOfScale).toBe(2)
  })
})
