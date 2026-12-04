import { STANDARD_TUNING } from './tuning'

/** A fretted position. string: 6 = low E … 1 = high E. */
export interface Position {
  string: number
  fret: number
  /** Semitones of bend (lead technique). */
  bend?: number
}

export function midiAt(p: Position): number {
  const open = STANDARD_TUNING[6 - p.string]!.midi
  return open + p.fret + (p.bend ?? 0)
}

/** Shorthand: "6:5" = string 6 fret 5; "3:7b2" = string 3 fret 7 bent 2 semitones. */
export function pos(spec: string): Position {
  const m = /^([1-6]):(\d+)(?:b(\d))?$/.exec(spec)
  if (!m) throw new Error(`Bad position ${spec}`)
  return { string: Number(m[1]), fret: Number(m[2]), ...(m[3] ? { bend: Number(m[3]) } : {}) }
}

export const positions = (specs: string): Position[] => specs.trim().split(/\s+/).map(pos)

export const SCALES = {
  minorPentatonic: [0, 3, 5, 7, 10],
  majorPentatonic: [0, 2, 4, 7, 9],
  major: [0, 2, 4, 5, 7, 9, 11],
  naturalMinor: [0, 2, 3, 5, 7, 8, 10],
} as const

export function inScale(midi: number, rootPc: number, intervals: readonly number[]): boolean {
  return intervals.includes((((midi - rootPc) % 12) + 12) % 12)
}
