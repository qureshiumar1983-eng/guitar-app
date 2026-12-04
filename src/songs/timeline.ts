import { chordFor, type Chart } from './chart'
import { isNoChord } from './chordSymbol'

export interface Beat {
  /** Global beat number from the first beat of the song. */
  index: number
  chord: string
  /** Index into chart.sections and the repeat pass. */
  section: number
  pass: number
  /** Bar number within the whole song (0-based). */
  bar: number
  /** Bar number within the section pass. */
  barInSection: number
  beatInBar: number
  /** True when this beat starts a new chord. */
  change: boolean
}

export interface SectionSpan {
  section: number
  pass: number
  label: string
  startBeat: number
  endBeat: number // exclusive
}

export interface Timeline {
  beats: Beat[]
  spans: SectionSpan[]
  beatsPerBar: number
}

export function sectionLabel(chart: Chart, i: number): string {
  const s = chart.sections[i]!
  return s.label ?? s.type.charAt(0).toUpperCase() + s.type.slice(1)
}

export function buildTimeline(chart: Chart, simplified = false): Timeline {
  const beats: Beat[] = []
  const spans: SectionSpan[] = []
  const per = chart.timeSignature.beats
  let bar = 0
  chart.sections.forEach((s, si) => {
    for (let pass = 0; pass < (s.repeat ?? 1); pass++) {
      const startBeat = beats.length
      s.bars.forEach((chords, b) => {
        chords.forEach((raw, k) => {
          const chord = isNoChord(raw) ? 'N.C.' : chordFor(chart, raw, simplified)
          const prev = beats[beats.length - 1]
          beats.push({
            index: beats.length,
            chord,
            section: si,
            pass,
            bar,
            barInSection: b,
            beatInBar: k,
            change: !prev || prev.chord !== chord,
          })
        })
        bar++
      })
      const label = sectionLabel(chart, si) + ((s.repeat ?? 1) > 1 ? ` (${pass + 1}/${s.repeat})` : '')
      spans.push({ section: si, pass, label, startBeat, endBeat: beats.length })
    }
  })
  return { beats, spans, beatsPerBar: per }
}

/** Fractional beat position for a media time, given a sync. */
export function beatAt(timeSec: number, offsetSec: number, bpm: number): number {
  return ((timeSec - offsetSec) * bpm) / 60
}

export function timeOfBeat(beat: number, offsetSec: number, bpm: number): number {
  return offsetSec + (beat * 60) / bpm
}

/** The next chord change after `beatIndex`, and how many beats away it is. */
export function nextChange(tl: Timeline, beatIndex: number): { beat: Beat; inBeats: number } | null {
  for (let i = Math.max(0, beatIndex + 1); i < tl.beats.length; i++) {
    const b = tl.beats[i]!
    if (b.change) return { beat: b, inBeats: i - beatIndex }
  }
  return null
}
