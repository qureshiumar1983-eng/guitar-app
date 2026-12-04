/**
 * Pure exercise logic. Each checker consumes ListenFrames (or onset times)
 * and reports progress, so it can be unit-tested without a microphone.
 */
import type { ListenFrame } from '../../audio/listener'
import { cosine, matchChord, missingPitchClasses, normalise, chordTemplate, type Chroma } from '../../audio/chroma'
import type { ChordShape } from '../../music/chords'
import { freqToMidi } from '../../music/notes'

type Frame = Pick<ListenFrame, 'time' | 'level' | 'onset' | 'pitch' | 'chroma'>

// ───────────── Single notes in sequence ─────────────

export interface NoteState {
  index: number
  done: boolean
  /** Currently heard pitch as fractional MIDI, or null. */
  heard: number | null
  /** Cents from the target (closest octave if anyOctave). */
  cents: number | null
}

export class NoteSequenceChecker {
  private index = 0
  private holdSince = 0
  private lastAdvance = -Infinity

  constructor(
    private readonly targets: number[],
    private readonly opts: { anyOctave?: boolean; holdMs?: number; toleranceCents?: number } = {},
  ) {}

  push(f: Frame): NoteState {
    const target = this.targets[this.index]
    if (target === undefined) return { index: this.index, done: true, heard: null, cents: null }
    const hold = this.opts.holdMs ?? 160
    const tol = this.opts.toleranceCents ?? 45

    let heard: number | null = null
    let cents: number | null = null
    if (f.pitch) {
      heard = freqToMidi(f.pitch.freq)
      let diff = heard - target
      if (this.opts.anyOctave) diff = ((((diff + 6) % 12) + 12) % 12) - 6
      cents = diff * 100
    }

    // Wait a moment after each success so the previous note's ring-out isn't counted.
    const ready = f.time - this.lastAdvance > 250
    if (ready && cents !== null && Math.abs(cents) <= tol) {
      this.holdSince ||= f.time
      if (f.time - this.holdSince >= hold) {
        this.index++
        this.holdSince = 0
        this.lastAdvance = f.time
      }
    } else {
      this.holdSince = 0
    }
    return { index: this.index, done: this.index >= this.targets.length, heard, cents }
  }
}

// ───────────── Chord after a strum ─────────────

/**
 * Collects the chroma for a short window after each strum and averages it,
 * which is far more reliable than judging a single frame.
 */
export class StrumWindow {
  private start = -Infinity
  private sum = new Float32Array(12)
  private count = 0

  constructor(
    private readonly fromMs = 60,
    private readonly toMs = 380,
  ) {}

  /** Returns the averaged chroma once the window after a strum closes. */
  push(f: Frame): Chroma | null {
    if (f.onset) {
      this.start = f.time
      this.sum = new Float32Array(12)
      this.count = 0
    }
    const age = f.time - this.start
    if (age >= this.fromMs && age <= this.toMs) {
      for (let i = 0; i < 12; i++) this.sum[i]! += f.chroma[i]!
      this.count++
      return null
    }
    if (age > this.toMs && this.count > 0) {
      const out = normalise(this.sum)
      this.count = 0
      this.start = -Infinity
      return out
    }
    return null
  }
}

export type ChordFeedback = { matched: boolean; heard: string; missing: number[] }

export class ChordSequenceChecker {
  private index = 0
  private window = new StrumWindow()

  constructor(private readonly targets: ChordShape[]) {}

  get current(): number {
    return this.index
  }

  /** Returns feedback after each strum, or null between strums. */
  push(f: Frame): (ChordFeedback & { index: number; done: boolean }) | null {
    const target = this.targets[this.index]
    if (!target) return null
    const chroma = this.window.push(f)
    if (!chroma) return null
    const m = matchChord(chroma, target)
    const fb = { matched: m.matched, heard: m.best.name, missing: m.matched ? [] : missingPitchClasses(chroma, target) }
    if (m.matched) this.index++
    return { ...fb, index: this.index, done: this.index >= this.targets.length }
  }
}

// ───────────── One-minute changes ─────────────

export class ChangeCounter {
  count = 0
  private last: 0 | 1 | null = null
  private window = new StrumWindow()
  private templates: [Chroma, Chroma]

  constructor(chords: [ChordShape, ChordShape]) {
    this.templates = [chordTemplate(chords[0]), chordTemplate(chords[1])]
  }

  /** Returns which chord (0/1) was just recognised, or null. */
  push(f: Frame): 0 | 1 | null {
    const chroma = this.window.push(f)
    if (!chroma) return null
    const a = cosine(chroma, this.templates[0])
    const b = cosine(chroma, this.templates[1])
    const best: 0 | 1 = a >= b ? 0 : 1
    if (Math.max(a, b) < 0.75 || Math.abs(a - b) < 0.02) return null
    if (this.last !== null && best !== this.last) this.count++
    this.last = best
    return best
  }
}

// ───────────── Strumming in time ─────────────

export interface StrumScore {
  score: number
  hits: boolean[]
  extras: number
  /** Typical lateness (+) or earliness (−) in ms, already allowed for. */
  offsetMs: number
}

/** Expected strum times (ms) for a pattern like "D.DU.UDU" over `bars` bars of 4/4. */
export function strumTimes(pattern: string, bpm: number, bars: number, startMs: number): number[] {
  const slotMs = 60000 / bpm / (pattern.length / 4)
  const times: number[] = []
  for (let b = 0; b < bars; b++)
    for (let s = 0; s < pattern.length; s++)
      if ('DUdux'.includes(pattern[s]!)) times.push(startMs + (b * pattern.length + s) * slotMs)
  return times
}

export function scoreStrums(expected: number[], onsets: number[], slotMs: number): StrumScore {
  // Mic and audio output add a fixed delay; find it from the data and allow for it.
  const deltas = expected
    .map((e) => {
      const near = onsets.reduce((best, o) => (Math.abs(o - e) < Math.abs(best - e) ? o : best), Infinity)
      return near - e
    })
    .filter((d) => Math.abs(d) < 180)
    .sort((a, b) => a - b)
  const offset = deltas.length ? deltas[Math.floor(deltas.length / 2)]! : 0
  const tol = Math.min(130, slotMs * 0.42)

  const used = new Set<number>()
  const hits = expected.map((e) => {
    let bestI = -1
    let bestD = Infinity
    onsets.forEach((o, i) => {
      const d = Math.abs(o - offset - e)
      if (!used.has(i) && d < bestD) {
        bestD = d
        bestI = i
      }
    })
    if (bestI >= 0 && bestD <= tol) {
      used.add(bestI)
      return true
    }
    return false
  })
  const extras = onsets.length - used.size
  const hitCount = hits.filter(Boolean).length
  const score = Math.max(0, Math.min(100, ((hitCount - extras * 0.5) / expected.length) * 100))
  return { score: Math.round(score), hits, extras, offsetMs: Math.round(offset) }
}

// ───────────── Improvisation ─────────────

export class ImprovTracker {
  inScale = 0
  outOfScale = 0
  private lastMidi: number | null = null
  private stableSince = 0
  private candidate: number | null = null
  private counted = false

  constructor(
    private readonly isInScale: (midi: number) => boolean,
    private readonly stableMs = 90,
  ) {}

  get total(): number {
    return this.inScale + this.outOfScale
  }

  /** Returns a newly played note (MIDI) and whether it fits, or null. */
  push(f: Frame): { midi: number; fits: boolean } | null {
    if (f.onset) this.counted = false
    if (!f.pitch) {
      this.candidate = null
      return null
    }
    const midi = Math.round(freqToMidi(f.pitch.freq))
    if (midi !== this.candidate) {
      this.candidate = midi
      this.stableSince = f.time
      return null
    }
    if (f.time - this.stableSince < this.stableMs) return null
    const isNew = midi !== this.lastMidi || !this.counted
    if (!isNew) return null
    this.lastMidi = midi
    this.counted = true
    const fits = this.isInScale(midi)
    if (fits) this.inScale++
    else this.outOfScale++
    return { midi, fits }
  }
}
