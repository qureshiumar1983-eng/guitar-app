import { describe, expect, it } from 'vitest'
import { findChord } from '../music/chords'
import { midiAt } from '../music/fretboard'
import { noteName } from '../music/notes'
import { LESSONS } from './lessons'

describe('lesson content', () => {
  it('has unique ids and lessons at every level', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length)
    for (const level of ['beginner', 'intermediate', 'advanced']) expect(LESSONS.some((l) => l.level === level)).toBe(true)
  })

  it('only references chords that exist', () => {
    for (const l of LESSONS) {
      const ids = [...l.steps.flatMap((s) => s.chords ?? [])]
      const ex = l.exercise
      if (ex.type === 'chords') ids.push(...ex.chords)
      if (ex.type === 'changes') ids.push(...ex.chords)
      if (ex.type === 'strum') ids.push(ex.chord)
      for (const id of ids) expect(findChord(id), `${l.id} → ${id}`).toBeDefined()
    }
  })

  it('every lesson ends with a checked exercise', () => {
    for (const l of LESSONS) expect(l.exercise, l.id).toBeDefined()
  })

  const names = (id: string) => {
    const ex = LESSONS.find((l) => l.id === id)!.exercise
    if (ex.type !== 'notes') throw new Error('not a notes exercise')
    return ex.notes.map((p) => noteName(midiAt(p))).join(' ')
  }

  it('scale and lick exercises contain the notes the text promises', () => {
    expect(names('b1-open-strings')).toBe('E A D G B E')
    expect(names('i3-minor-pentatonic')).toBe('A C D E G A')
    expect(names('i4-major-scale')).toBe('G A B C D E F# G')
    expect(names('a2-pentatonic-lick')).toBe('A G E D C A')
    expect(names('a3-chord-tones')).toBe('A C# E A C E')
    expect(names('a1-bends')).toBe('D E G A')
  })
})
