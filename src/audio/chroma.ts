import { CHORDS, chordMidiNotes, type ChordShape } from '../music/chords'

/** A 12-bin pitch-class profile (C = 0 … B = 11), unit length. */
export type Chroma = Float32Array

const MIN_FREQ = 70
const MAX_FREQ = 1600

/**
 * Fold a linear magnitude spectrum into 12 pitch classes.
 * Bins far from a semitone centre count less, which reduces smearing.
 */
export function chromaFromSpectrum(mags: ArrayLike<number>, sampleRate: number, fftSize: number): Chroma {
  const chroma = new Float32Array(12)
  const binHz = sampleRate / fftSize
  const lo = Math.max(1, Math.floor(MIN_FREQ / binHz))
  const hi = Math.min(mags.length - 1, Math.ceil(MAX_FREQ / binHz))
  for (let k = lo; k <= hi; k++) {
    const m = mags[k]!
    // Keep only local peaks: sidelobes and noise floor add little but blur.
    if (m <= mags[k - 1]! || m < mags[k + 1]!) continue
    const freq = k * binHz
    const semis = 12 * Math.log2(freq / 440) + 69
    const nearest = Math.round(semis)
    const offset = Math.abs(semis - nearest)
    const weight = Math.max(0, 1 - offset * 2) // 1 at centre, 0 at a quarter-tone
    chroma[((nearest % 12) + 12) % 12]! += Math.sqrt(m) * weight
  }
  return normalise(chroma)
}

/** Convert an AnalyserNode's dB spectrum to linear magnitudes, in place into `out`. */
export function dbToLinear(db: Float32Array, out: Float32Array): Float32Array {
  for (let i = 0; i < db.length; i++) out[i] = Math.pow(10, db[i]! / 20)
  return out
}

export function normalise(v: Float32Array): Float32Array {
  let sum = 0
  for (let i = 0; i < v.length; i++) sum += v[i]! * v[i]!
  const len = Math.sqrt(sum)
  if (len > 0) for (let i = 0; i < v.length; i++) v[i]! /= len
  return v
}

export function cosine(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let dot = 0
  for (let i = 0; i < 12; i++) dot += a[i]! * b[i]!
  return dot
}

/** Expected chroma for a voicing, including the strongest overtones of each string. */
export function chordTemplate(shape: Pick<ChordShape, 'frets'>): Chroma {
  const t = new Float32Array(12)
  for (const midi of chordMidiNotes(shape)) {
    const pc = midi % 12
    t[pc]! += 1
    t[(pc + 7) % 12]! += 0.3 // 3rd harmonic
    t[(pc + 4) % 12]! += 0.12 // 5th harmonic
  }
  return normalise(t)
}

const templateCache = new Map<string, Chroma>()
function cachedTemplate(shape: ChordShape): Chroma {
  let t = templateCache.get(shape.id)
  if (!t) {
    t = chordTemplate(shape)
    templateCache.set(shape.id, t)
  }
  return t
}

export interface ChordMatch {
  /** Similarity to the target chord (0..1). */
  score: number
  /** Best-matching library chord. */
  best: ChordShape
  bestScore: number
  matched: boolean
}

/**
 * Is `chroma` the target chord? It must be similar enough, and no
 * other chord in the library may fit clearly better.
 */
export function matchChord(chroma: Chroma, target: ChordShape, candidates: ChordShape[] = CHORDS, minScore = 0.8): ChordMatch {
  const score = cosine(chroma, cachedTemplate(target))
  let best = target
  let bestScore = score
  for (const c of candidates) {
    if (c.id === target.id) continue
    const s = cosine(chroma, cachedTemplate(c))
    if (s > bestScore) {
      best = c
      bestScore = s
    }
  }
  const matched = score >= minScore && score >= bestScore - 0.03
  return { score, best, bestScore, matched }
}

/** Pitch classes of the target that are much quieter than expected: likely muted or buzzing strings. */
export function missingPitchClasses(chroma: Chroma, target: Pick<ChordShape, 'frets'>): number[] {
  const pcs = [...new Set(chordMidiNotes(target).map((m) => m % 12))]
  const max = Math.max(...chroma)
  return pcs.filter((pc) => chroma[pc]! < max * 0.3)
}

/** Template for a set of pitch classes (root first), with the same overtone weights as `chordTemplate`. */
export function pitchClassTemplate(pcs: number[]): Chroma {
  const t = new Float32Array(12)
  pcs.forEach((pc, i) => {
    const w = i === 0 ? 1.5 : 1 // the root is usually doubled on guitar
    t[pc % 12]! += w
    t[(pc + 7) % 12]! += 0.3 * w
    t[(pc + 4) % 12]! += 0.12 * w
  })
  return normalise(t)
}

/** Shift a chroma up by `semitones` (e.g. for a capo). */
export function rotateChroma(c: ArrayLike<number>, semitones: number): Chroma {
  const out = new Float32Array(12)
  for (let i = 0; i < 12; i++) out[(i + semitones + 120) % 12] = c[i]!
  return out
}
