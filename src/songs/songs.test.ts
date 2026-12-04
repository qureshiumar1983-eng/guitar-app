import { describe, expect, it } from 'vitest'
import knockin from '../../samples/knockin-on-heavens-door.json'
import standByMe from '../../samples/stand-by-me.json'
import { parseChartJson, validateChart } from './chart'
import { displayChord, parseChord, shapeFor } from './chordSymbol'
import { fitTaps } from './sync'
import { beatAt, buildTimeline, nextChange, timeOfBeat } from './timeline'
import { parseVideoId } from './youtube'

describe('chord symbols', () => {
  it('parses common symbols', () => {
    expect(parseChord('F#m')).toMatchObject({ root: 6, quality: 'm', pcs: [6, 9, 1] })
    expect(parseChord('Bbmaj7')?.pcs.sort((a, b) => a - b)).toEqual([2, 5, 9, 10])
    expect(parseChord('D/F#')).toMatchObject({ root: 2, bass: 6, symbol: 'D/F#' })
    expect(parseChord('H7')).toBeNull()
  })

  it('finds library shapes, including enharmonics', () => {
    expect(shapeFor('A#')?.id).toBe('bb')
    expect(shapeFor('Gbm')?.id).toBe('fsm')
    expect(shapeFor('F')?.id).toBe('f')
    expect(shapeFor('D/F#')?.id).toBe('d')
    expect(shapeFor('Ebmaj7')).toBeUndefined()
    expect(displayChord('F#m')).toBe('F♯m')
  })
})

describe('chart validation', () => {
  it('accepts both sample charts', () => {
    for (const c of [knockin, standByMe]) {
      const r = validateChart(c)
      expect(r.ok, JSON.stringify(!r.ok && r.errors)).toBe(true)
    }
  })

  it('explains what is wrong', () => {
    const bad = structuredClone(standByMe) as Record<string, unknown>
    ;(bad.sections as { bars: string[][] }[])[0]!.bars[0] = ['A', 'A', 'A']
    ;(bad.sections as { bars: string[][] }[])[1]!.bars[1] = ['Q', 'A', 'A', 'A']
    bad.lyrics = 'la la'
    const r = validateChart(bad)
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.errors).toContain('lyrics: unknown field (charts have no lyrics or other extra fields)')
      expect(r.errors).toContain('sections[0].bars[0]: has 3 beats, expected 4')
      expect(r.errors).toContain('sections[1].bars[1][0]: "Q" is not a chord I recognise')
    }
  })

  it('reports broken JSON and generates an id', () => {
    const r = parseChartJson('{ "title": ')
    expect(r.ok).toBe(false)
    const { id: _id, ...noId } = knockin
    const ok = validateChart(noId)
    expect(ok.ok && ok.chart.id).toBe('bob-dylan-knockin-on-heaven-s-door')
  })
})

describe('timeline', () => {
  const tl = buildTimeline(validateChart(standByMe).ok ? (standByMe as never) : (null as never))

  it('expands repeats', () => {
    // 7 sections × 2 repeats × 8 bars × 4 beats
    expect(tl.beats).toHaveLength(7 * 2 * 8 * 4)
    expect(tl.spans[1]!.label).toBe('Intro (2/2)')
    expect(tl.spans[2]!.label).toBe('Verse 1 (1/2)')
  })

  it('marks chord changes and finds the next one', () => {
    expect(tl.beats[0]).toMatchObject({ chord: 'A', change: true })
    expect(tl.beats[1]!.change).toBe(false)
    expect(tl.beats[8]).toMatchObject({ chord: 'F#m', change: true })
    expect(nextChange(tl, 5)).toMatchObject({ beat: { chord: 'F#m' }, inBeats: 3 })
  })

  it('applies the simplified version', () => {
    const simple = buildTimeline(standByMe as never, true)
    expect(simple.beats.slice(0, 32).filter((b) => b.change).map((b) => b.chord)).toEqual(['G', 'Em', 'C', 'D', 'G'])
  })

  it('maps time to beats both ways', () => {
    expect(beatAt(timeOfBeat(10, 2.5, 120), 2.5, 120)).toBeCloseTo(10)
  })
})

describe('tap sync', () => {
  it('fits tempo and offset even with a skipped tap and jitter', () => {
    const period = 60 / 118
    const taps = [0, 1, 2, 4, 5, 6, 7, 8].map((i, k) => 3.2 + i * period + (k % 2 ? 0.015 : -0.015))
    const fit = fitTaps(taps, 118)!
    expect(fit.bpm).toBeCloseTo(118, 0)
    expect(fit.offsetSec).toBeCloseTo(3.2, 1)
    expect(fit.errorMs).toBeLessThan(25)
  })

  it('corrects tapping every other beat', () => {
    const taps = [0, 1, 2, 3, 4, 5].map((i) => 1 + i * (120 / 69))
    expect(fitTaps(taps, 69)!.bpm).toBeCloseTo(69, 0)
  })
})

describe('YouTube links', () => {
  it.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s', 'dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ?si=abc', 'dQw4w9WgXcQ'],
    ['https://m.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/shorts/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['youtube.com/embed/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://vimeo.com/123', null],
  ])('%s', (url, id) => expect(parseVideoId(url)).toBe(id))
})
