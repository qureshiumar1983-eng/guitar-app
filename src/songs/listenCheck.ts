import { chordTemplate, cosine, normalise, pitchClassTemplate, rotateChroma, type Chroma } from '../audio/chroma'
import { parseChord, shapeFor } from './chordSymbol'
import { timeOfBeat, type Timeline } from './timeline'

/** A moment in the song where the player should strum: a chord change, or the start of a bar. */
export interface SongEvent {
  /** Position in the event list. */
  n: number
  beat: number
  chord: string
  /** Media time of the beat, seconds. */
  time: number
  /** The window closes here (next event, or a bar later). */
  end: number
  change: boolean
}

export function buildEvents(timeline: Timeline, offsetSec: number, bpm: number): SongEvent[] {
  const marks = timeline.beats.filter((b) => b.chord !== 'N.C.' && (b.change || b.beatInBar === 0))
  const per = timeline.beatsPerBar
  return marks.map((b, n) => {
    const nextBeat = Math.min(marks[n + 1]?.index ?? Infinity, b.index + per)
    return {
      n,
      beat: b.index,
      chord: b.chord,
      time: timeOfBeat(b.index, offsetSec, bpm),
      end: timeOfBeat(nextBeat, offsetSec, bpm),
      change: b.change,
    }
  })
}

const ROOT_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']

/**
 * Matches heard chroma against chart chords. Chart chords are shapes
 * relative to the capo, so templates are shifted up by the capo.
 * Candidates are the song's own chords plus every major and minor triad.
 */
export class SongChordMatcher {
  private readonly templates = new Map<string, { t: Chroma; key: string }>()
  private readonly candidates: string[]

  constructor(songChords: string[], private readonly capo = 0, private readonly minScore = 0.78) {
    const triads = ROOT_NAMES.flatMap((r) => [r, `${r}m`])
    const seen = new Set<string>()
    this.candidates = [...songChords, ...triads].filter((c) => {
      const k = this.entry(c)?.key
      if (!k || seen.has(k)) return false
      seen.add(k)
      return true
    })
  }

  private entry(symbol: string) {
    let e = this.templates.get(symbol)
    if (e) return e
    const p = parseChord(symbol)
    if (!p) return undefined
    const shape = shapeFor(symbol)
    const base = shape && p.bass === undefined ? chordTemplate(shape) : pitchClassTemplate(p.bass !== undefined ? [p.bass, ...p.pcs] : p.pcs)
    e = { t: rotateChroma(base, this.capo), key: [...p.pcs].sort((a, b) => a - b).join(',') + (p.bass !== undefined ? `/${p.bass}` : '') }
    this.templates.set(symbol, e)
    return e
  }

  match(chroma: Chroma, target: string): { matched: boolean; score: number; heard: string } {
    const te = this.entry(target)
    if (!te) return { matched: true, score: 1, heard: target } // unknown symbol: don't penalise
    const score = cosine(chroma, te.t)
    let heard = target
    let best = score
    for (const c of this.candidates) {
      const e = this.entry(c)!
      if (e.key === te.key) continue
      const s = cosine(chroma, e.t)
      if (s > best) {
        best = s
        heard = c
      }
    }
    return { matched: score >= this.minScore && score >= best - 0.03, score, heard }
  }
}

export type Verdict = 'right' | 'late' | 'wrong' | 'missed'

export interface Graded {
  event: SongEvent
  verdict: Verdict
  /** What it sounded like, for wrong chords. */
  heard?: string
  /** Real-time offset from the beat (positive = late), ms. */
  deltaMs?: number
}

export interface SongFrame {
  /** Media time, seconds. */
  t: number
  /** Playback rate (0.5, 0.75, 1). */
  rate: number
  onset: boolean
  level: number
  chroma: Chroma
}

export interface ListenOptions {
  /** How early a strum may come and still count, real ms. */
  earlyMs: number
  /** Strums later than this are "late", real ms. */
  lateMs: number
  /** How long to listen after the strum before judging, real ms. */
  listenMs: number
  minLevel: number
}

const DEFAULTS: ListenOptions = { earlyMs: 150, lateMs: 180, listenMs: 250, minLevel: 0.01 }

/**
 * Follows the song in media time and judges each strum against the chord
 * expected at that point. Handles seeks (loops) by re-finding its place.
 * A held chord's bar start with no strum is skipped, not counted as missed.
 */
export class SongListenChecker {
  private i = 0
  private decided = -1
  private lastT = Number.NEGATIVE_INFINITY
  private pending: { onsetT: number; sum: Float32Array; n: number } | null = null
  private readonly opts: ListenOptions

  constructor(
    private readonly events: SongEvent[],
    private readonly matcher: SongChordMatcher,
    opts: Partial<ListenOptions> = {},
  ) {
    this.opts = { ...DEFAULTS, ...opts }
  }

  push(f: SongFrame): Graded[] {
    const out: Graded[] = []
    if (f.t < this.lastT - 0.3 || f.t > this.lastT + 2) this.seek(f.t)
    this.lastT = f.t

    // Close windows that have passed.
    while (this.i < this.events.length && f.t >= this.events[this.i]!.end) {
      const ev = this.events[this.i]!
      if (this.decided !== this.i) {
        if (this.pending && this.pending.n > 0) out.push(this.decide(ev, f.rate))
        else if (ev.change) out.push({ event: ev, verdict: 'missed' })
      }
      this.i++
      this.pending = null
    }

    const ev = this.events[this.i]
    if (!ev || this.decided === this.i) return out
    if (f.t < ev.time - (this.opts.earlyMs / 1000) * f.rate) return out

    if (!this.pending) {
      if (f.onset) this.pending = { onsetT: f.t, sum: new Float32Array(12), n: 0 }
      return out
    }
    if (f.level >= this.opts.minLevel) {
      for (let k = 0; k < 12; k++) this.pending.sum[k]! += f.chroma[k]!
      this.pending.n++
    }
    if (f.t - this.pending.onsetT >= (this.opts.listenMs / 1000) * f.rate && this.pending.n >= 2) {
      out.push(this.decide(ev, f.rate))
    }
    return out
  }

  private decide(ev: SongEvent, rate: number): Graded {
    const p = this.pending!
    this.decided = ev.n
    this.pending = null
    const m = this.matcher.match(normalise(new Float32Array(p.sum)), ev.chord)
    const deltaMs = ((p.onsetT - ev.time) / rate) * 1000
    if (!m.matched) return { event: ev, verdict: 'wrong', heard: m.heard, deltaMs }
    return { event: ev, verdict: deltaMs > this.opts.lateMs ? 'late' : 'right', deltaMs }
  }

  private seek(t: number) {
    this.pending = null
    this.decided = -1
    this.i = this.events.findIndex((e) => e.end > t)
    if (this.i < 0) this.i = this.events.length
  }
}

export interface ListenSummary {
  graded: number
  right: number
  late: number
  wrong: number
  missed: number
  /** Right counts fully, late counts half. 0-100. */
  accuracy: number
}

export function summarise(results: Graded[]): ListenSummary {
  const c = { right: 0, late: 0, wrong: 0, missed: 0 }
  for (const r of results) c[r.verdict]++
  const graded = results.length
  const accuracy = graded ? Math.round(((c.right + c.late * 0.5) / graded) * 100) : 0
  return { graded, ...c, accuracy }
}
