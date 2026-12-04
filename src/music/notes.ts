export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
export type NoteName = (typeof NOTE_NAMES)[number]

export const A4_MIDI = 69

/** Frequency in Hz of a MIDI note number (A4 = 69 = 440 Hz by default). */
export function midiToFreq(midi: number, a4 = 440): number {
  return a4 * Math.pow(2, (midi - A4_MIDI) / 12)
}

/** Fractional MIDI note number for a frequency. */
export function freqToMidi(freq: number, a4 = 440): number {
  return A4_MIDI + 12 * Math.log2(freq / a4)
}

/** Pitch class 0..11 (C = 0). */
export function pitchClass(midi: number): number {
  return ((Math.round(midi) % 12) + 12) % 12
}

export function noteName(midi: number): NoteName {
  return NOTE_NAMES[pitchClass(midi)]!
}

export function octave(midi: number): number {
  return Math.floor(Math.round(midi) / 12) - 1
}

/** Cents from target frequency (positive = sharp). */
export function centsOff(freq: number, targetFreq: number): number {
  return 1200 * Math.log2(freq / targetFreq)
}

/** Nearest note to a frequency and how many cents away it is. */
export function nearestNote(freq: number, a4 = 440): { midi: number; cents: number } {
  const exact = freqToMidi(freq, a4)
  const midi = Math.round(exact)
  return { midi, cents: (exact - midi) * 100 }
}

/** Display with a proper sharp sign. */
export function prettyNote(name: string): string {
  return name.replace('#', '♯').replace(/([A-G])b/, '$1♭')
}
