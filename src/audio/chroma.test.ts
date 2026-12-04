import { describe, expect, it } from 'vitest'
import { findChord } from '../music/chords'
import { midiToFreq } from '../music/notes'
import { chordMidiNotes } from '../music/chords'
import { chromaFromSpectrum, matchChord, missingPitchClasses } from './chroma'
import { magnitudeSpectrum } from './fft'

const SR = 48000
const N = 8192

/** Strings ringing together with guitar-like overtones and slight detuning. */
function render(midis: number[], detuneCents = 0): Float32Array {
  const out = new Float32Array(N)
  midis.forEach((m, s) => {
    const f = midiToFreq(m) * Math.pow(2, ((s % 2 ? 1 : -1) * detuneCents) / 1200)
    for (let h = 1; h <= 8; h++) {
      const amp = 1 / Math.pow(h, 1.4)
      for (let i = 0; i < N; i++) out[i]! += amp * Math.sin((2 * Math.PI * f * h * i) / SR + s)
    }
  })
  return out
}

function chromaOf(midis: number[], detune = 0) {
  return chromaFromSpectrum(magnitudeSpectrum(render(midis, detune)), SR, N)
}

describe('chord matching', () => {
  const ids = ['c', 'g', 'd', 'a', 'e', 'am', 'em', 'dm', 'f', 'bm', 'e7', 'g7', 'cadd9', 'fmaj7']

  it.each(ids)('recognises %s', (id) => {
    const chord = findChord(id)!
    const m = matchChord(chromaOf(chordMidiNotes(chord), 6), chord)
    expect(m.matched, `${id}: score ${m.score.toFixed(2)}, best ${m.best.id} ${m.bestScore.toFixed(2)}`).toBe(true)
  })

  it.each([
    ['c', 'am'],
    ['g', 'em'],
    ['a', 'am'],
    ['d', 'dm'],
    ['e', 'em'],
    ['c', 'g'],
  ])('does not accept %s when %s is played', (target, played) => {
    const m = matchChord(chromaOf(chordMidiNotes(findChord(played)!)), findChord(target)!)
    expect(m.matched).toBe(false)
  })

  it('names the string that is not ringing', () => {
    // C chord with the open G string muted.
    const c = findChord('c')!
    const notes = chordMidiNotes({ frets: [-1, 3, 2, -1, 1, 0] })
    const missing = missingPitchClasses(chromaOf(notes), c)
    expect(missing).toEqual([]) // G is still present as an overtone of C...
    // …but a C with no E at all is flagged.
    const noE = chordMidiNotes({ frets: [-1, 3, -1, 0, 1, -1] })
    expect(missingPitchClasses(chromaOf(noE), c)).toContain(4)
  })
})
