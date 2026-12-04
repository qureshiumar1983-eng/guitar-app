import { describe, expect, it } from 'vitest'
import { pitchClassTemplate, rotateChroma, type Chroma } from '../audio/chroma'
import type { Chart } from './chart'
import { parseChord } from './chordSymbol'
import { buildEvents, SongChordMatcher, SongListenChecker, summarise, type Graded } from './listenCheck'
import { buildTimeline } from './timeline'

const chart: Chart = {
  schemaVersion: 1,
  title: 'T',
  artist: 'A',
  key: 'G',
  tempo: 60,
  timeSignature: { beats: 4, unit: 4 },
  capo: 0,
  difficulty: 'beginner',
  sections: [{ type: 'verse', bars: [['G', 'G', 'G', 'G'], ['G', 'G', 'G', 'G'], ['C', 'C', 'D', 'D']] }],
} as unknown as Chart

const sound = (symbol: string, capo = 0): Chroma => rotateChroma(pitchClassTemplate(parseChord(symbol)!.pcs), capo)

/** Simulate 60 fps frames; `strums` are [mediaTime, chord] pairs. */
function play(checker: SongListenChecker, strums: [number, string][], until: number, rate = 1, capo = 0): Graded[] {
  const out: Graded[] = []
  let current: Chroma = new Float32Array(12)
  let level = 0
  for (let t = 0; t <= until; t += rate / 60) {
    const s = strums.find(([at]) => at <= t && at > t - rate / 60)
    if (s) {
      current = sound(s[1], capo)
      level = 0.1
    }
    out.push(...checker.push({ t, rate, onset: !!s, level, chroma: current }))
  }
  return out
}

describe('buildEvents', () => {
  it('marks chord changes and bar starts of held chords', () => {
    const ev = buildEvents(buildTimeline(chart), 1, 60)
    expect(ev.map((e) => [e.beat, e.chord, e.change])).toEqual([
      [0, 'G', true],
      [4, 'G', false],
      [8, 'C', true],
      [10, 'D', true],
    ])
    expect(ev[0]!.time).toBe(1)
    expect(ev[2]!.end).toBe(11) // closes at the D change
  })
})

describe('SongListenChecker', () => {
  const make = (capo = 0) => {
    const events = buildEvents(buildTimeline(chart), 1, 60)
    return new SongListenChecker(events, new SongChordMatcher(['G', 'C', 'D'], capo))
  }

  it('grades right, late, wrong and missed', () => {
    const r = play(make(), [
      [1.05, 'G'], // on time
      [5.4, 'G'], // late
      [9.0, 'Am'], // wrong chord at the C change
      // nothing at the D change
    ], 16)
    expect(r.map((g) => g.verdict)).toEqual(['right', 'late', 'wrong', 'missed'])
    expect(r[2]!.heard).toBe('Am')
    expect(summarise(r)).toMatchObject({ graded: 4, right: 1, late: 1, wrong: 1, missed: 1, accuracy: 38 })
  })

  it('accepts a slightly early strum and skips silent held bars', () => {
    const r = play(make(), [[0.9, 'G'], [9.0, 'C'], [11.0, 'D']], 14)
    expect(r.map((g) => [g.event.beat, g.verdict])).toEqual([[0, 'right'], [8, 'right'], [10, 'right']])
  })

  it('judges in real time when slowed down', () => {
    // At half speed 100 ms of media time is 200 ms of real time: late.
    const r = play(make(), [[1.1, 'G']], 3, 0.5)
    expect(r[0]).toMatchObject({ verdict: 'late', deltaMs: expect.closeTo(200, -2) })
  })

  it('transposes chart shapes by the capo', () => {
    // Capo 2: the "G" shape sounds as A.
    const r = play(make(2), [[1.0, 'G']], 2, 1, 2)
    expect(r[0]!.verdict).toBe('right')
    const wrong = play(make(2), [[1.0, 'G']], 2, 1, 0) // sounding G, not A
    expect(wrong[0]!.verdict).toBe('wrong')
  })

  it('re-finds its place after a loop seek', () => {
    const c = make()
    const first = play(c, [[9.0, 'C']], 10)
    expect(first.at(-1)).toMatchObject({ verdict: 'right' })
    // Jump back to 8.5 s and play C again.
    const again: Graded[] = []
    for (let t = 8.5; t < 10; t += 1 / 60) {
      again.push(...c.push({ t, rate: 1, onset: Math.abs(t - 9.0) < 1 / 120, level: 0.1, chroma: sound('C') }))
    }
    expect(again.map((g) => g.verdict)).toEqual(['right'])
  })
})
