import { describe, expect, it } from 'vitest'
import { centsOff, freqToMidi, midiToFreq, nearestNote, noteName, octave } from './notes'
import { closestString, STANDARD_TUNING } from './tuning'
import { CHORDS, chordMidiNotes, diagramBaseFret, findChord } from './chords'

describe('notes', () => {
  it('converts between MIDI and frequency', () => {
    expect(midiToFreq(69)).toBeCloseTo(440)
    expect(midiToFreq(40)).toBeCloseTo(82.41, 1)
    expect(freqToMidi(110)).toBeCloseTo(45)
  })

  it('names notes', () => {
    expect(noteName(40)).toBe('E')
    expect(octave(40)).toBe(2)
    expect(noteName(61)).toBe('C#')
  })

  it('measures cents', () => {
    expect(centsOff(440 * Math.pow(2, 10 / 1200), 440)).toBeCloseTo(10)
    expect(nearestNote(445).cents).toBeCloseTo(19.56, 1)
  })
})

describe('tuning', () => {
  it('is standard EADGBE', () => {
    expect(STANDARD_TUNING.map((s) => s.label).join('')).toBe('EADGBE')
    expect(STANDARD_TUNING.map((s) => s.number)).toEqual([6, 5, 4, 3, 2, 1])
  })

  it('finds the closest string', () => {
    expect(closestString(108).label).toBe('A')
    expect(closestString(200).number).toBe(3)
    expect(closestString(330).number).toBe(1)
  })
})

describe('chord library', () => {
  it('has unique ids and six strings per shape', () => {
    expect(new Set(CHORDS.map((c) => c.id)).size).toBe(CHORDS.length)
    for (const c of CHORDS) {
      expect(c.frets, c.id).toHaveLength(6)
      expect(c.fingers, c.id).toHaveLength(6)
    }
  })

  it('only assigns fingers to fretted strings, and every fretted string has a finger', () => {
    for (const c of CHORDS) {
      c.frets.forEach((fret, i) => {
        if (fret > 0) expect(c.fingers[i], `${c.id} string ${i}`).toBeGreaterThan(0)
        else expect(c.fingers[i], `${c.id} string ${i}`).toBe(0)
      })
    }
  })

  it('fits every shape in a five-fret window', () => {
    for (const c of CHORDS) {
      const base = diagramBaseFret(c)
      const top = Math.max(...c.frets)
      expect(top - base, c.id).toBeLessThan(5)
    }
  })

  // The notes each voicing sounds must belong to the chord it claims to be.
  const expected: Record<string, string[]> = {
    c: ['C', 'E', 'G'], a: ['A', 'C#', 'E'], g: ['G', 'B', 'D'], e: ['E', 'G#', 'B'], d: ['D', 'F#', 'A'],
    f: ['F', 'A', 'C'], 'f-easy': ['F', 'A', 'C'], bb: ['A#', 'D', 'F'], b: ['B', 'D#', 'F#'],
    am: ['A', 'C', 'E'], em: ['E', 'G', 'B'], dm: ['D', 'F', 'A'], bm: ['B', 'D', 'F#'], fsm: ['F#', 'A', 'C#'],
    cm: ['C', 'D#', 'G'], gm: ['G', 'A#', 'D'],
    a7: ['A', 'C#', 'E', 'G'], b7: ['B', 'D#', 'F#', 'A'], c7: ['C', 'E', 'A#'] /* common voicing omits the 5th */, d7: ['D', 'F#', 'A', 'C'],
    e7: ['E', 'G#', 'B', 'D'], g7: ['G', 'B', 'D', 'F'], am7: ['A', 'C', 'E', 'G'], em7: ['E', 'G', 'B', 'D'],
    dm7: ['D', 'F', 'A', 'C'], cmaj7: ['C', 'E', 'G', 'B'], fmaj7: ['F', 'A', 'C', 'E'], amaj7: ['A', 'C#', 'E', 'G#'],
    dmaj7: ['D', 'F#', 'A', 'C#'],
    dsus2: ['D', 'E', 'A'], dsus4: ['D', 'G', 'A'], asus2: ['A', 'B', 'E'], asus4: ['A', 'D', 'E'], esus4: ['E', 'A', 'B'],
    cadd9: ['C', 'E', 'G', 'D'],
    e5: ['E', 'B'], a5: ['A', 'E'], d5: ['D', 'A'], f5: ['F', 'C'], g5: ['G', 'D'], c5: ['C', 'G'],
  }

  it.each(Object.entries(expected))('%s sounds the right notes', (id, notes) => {
    const chord = findChord(id)!
    expect(chord).toBeDefined()
    const sounded = new Set(chordMidiNotes(chord).map(noteName))
    expect([...sounded].sort()).toEqual([...notes].sort())
  })

  it('covers every chord in the library', () => {
    expect(CHORDS.map((c) => c.id).sort()).toEqual(Object.keys(expected).sort())
  })
})
