import { centsOff, midiToFreq, nearestNote } from '../../music/notes'
import { closestString, type GuitarString } from '../../music/tuning'

export const IN_TUNE_CENTS = 5

export type Direction = 'flat' | 'sharp' | 'in-tune'

export interface TuningResult {
  /** Detected note, e.g. MIDI 45 = A2 */
  detectedMidi: number
  /** String being tuned (chosen or auto-detected) */
  target: GuitarString
  /** Cents from the target string's pitch, positive = sharp */
  cents: number
  direction: Direction
  freq: number
}

export function evaluate(freq: number, lockedString: GuitarString | null, a4 = 440): TuningResult {
  const target = lockedString ?? closestString(freq, a4)
  const cents = centsOff(freq, midiToFreq(target.midi, a4))
  const direction: Direction = Math.abs(cents) <= IN_TUNE_CENTS ? 'in-tune' : cents < 0 ? 'flat' : 'sharp'
  return { detectedMidi: nearestNote(freq, a4).midi, target, cents, direction, freq }
}

export function instruction(r: TuningResult): string {
  if (r.direction === 'in-tune') return 'In tune'
  const far = Math.abs(r.cents) > 50
  if (r.direction === 'flat') return far ? 'Too low: tighten' : 'Tighten a little'
  return far ? 'Too high: loosen' : 'Loosen a little'
}
