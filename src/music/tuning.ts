import { midiToFreq, noteName } from './notes'

export interface GuitarString {
  /** 6 = low E … 1 = high E */
  number: number
  midi: number
  label: string
}

/** Standard tuning, low to high: E2 A2 D3 G3 B3 E4. */
export const STANDARD_TUNING: GuitarString[] = [40, 45, 50, 55, 59, 64].map((midi, i) => ({
  number: 6 - i,
  midi,
  label: noteName(midi),
}))

/** The string whose open pitch is closest (in cents) to the given frequency. */
export function closestString(freq: number, a4 = 440): GuitarString {
  let best = STANDARD_TUNING[0]!
  let bestDist = Infinity
  for (const s of STANDARD_TUNING) {
    const d = Math.abs(Math.log2(freq / midiToFreq(s.midi, a4)))
    if (d < bestDist) {
      bestDist = d
      best = s
    }
  }
  return best
}
