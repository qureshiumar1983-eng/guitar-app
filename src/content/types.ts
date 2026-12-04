import type { Position } from '../music/fretboard'

export type Level = 'beginner' | 'intermediate' | 'advanced'

export const LEVELS: { id: Level; label: string; blurb: string }[] = [
  { id: 'beginner', label: 'Beginner', blurb: 'Open chords, strumming and clean chord changes.' },
  { id: 'intermediate', label: 'Intermediate', blurb: 'Barre chords, scales and fingerpicking.' },
  { id: 'advanced', label: 'Advanced', blurb: 'Lead playing, theory and improvisation.' },
]

export interface Step {
  title: string
  text: string[]
  /** Chord ids to show as diagrams. */
  chords?: string[]
  /** Positions to show on a fretboard. */
  fretboard?: { positions: Position[]; roots?: number[] }
  tip?: string
}

export type Exercise =
  | {
      type: 'notes'
      /** Play these positions in order. */
      notes: Position[]
      /** Accept the same note name in any octave (theory exercises). */
      anyOctave?: boolean
      prompt?: string
    }
  | { type: 'chords'; chords: string[]; prompt?: string }
  | { type: 'changes'; chords: [string, string]; seconds: number; goal: number }
  | { type: 'strum'; chord: string; bpm: number; pattern: string; bars: number }
  | {
      type: 'improv'
      rootPc: number
      scale: readonly number[]
      scaleName: string
      notesNeeded: number
      shape: Position[]
    }

export interface Lesson {
  id: string
  level: Level
  title: string
  summary: string
  minutes: number
  steps: Step[]
  exercise: Exercise
}

export interface ExerciseResult {
  /** 0–100 */
  score: number
  passed: boolean
  detail?: string
}
