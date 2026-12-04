import { isValidChordSymbol } from './chordSymbol'
import type { Level } from '../content/types'

export const SECTION_TYPES = ['intro', 'verse', 'prechorus', 'chorus', 'bridge', 'solo', 'interlude', 'outro'] as const
export type SectionType = (typeof SECTION_TYPES)[number]

export interface ChartSection {
  type: SectionType
  label?: string
  repeat?: number
  /** One array per bar, one chord symbol per beat. */
  bars: string[][]
}

export interface Chart {
  schemaVersion: 1
  id?: string
  title: string
  artist: string
  key: string
  tempo: number
  timeSignature: { beats: number; unit: 2 | 4 | 8 }
  capo?: number
  difficulty: Level
  strumming?: { subdivision?: 8 | 16; pattern: string }
  sections: ChartSection[]
  simplified?: { capo?: number; chordMap: Record<string, string>; note?: string }
  youtube?: { videoId?: string; searchQuery?: string }
}

export type ValidationResult = { ok: true; chart: Chart & { id: string } } | { ok: false; errors: string[] }

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/**
 * Validates a chart against docs/chart.schema.json plus the rules JSON
 * Schema can't express (beats per bar, parseable chords). Messages are
 * written for a person fixing the JSON by hand.
 */
export function validateChart(input: unknown): ValidationResult {
  const errors: string[] = []
  const err = (path: string, msg: string) => errors.push(`${path}: ${msg}`)

  if (!isObj(input)) return { ok: false, errors: ['The chart must be a JSON object { … }.'] }
  const c = input

  const allowed = new Set(['schemaVersion', 'id', 'title', 'artist', 'key', 'tempo', 'timeSignature', 'capo', 'difficulty', 'strumming', 'sections', 'simplified', 'youtube'])
  for (const k of Object.keys(c)) if (!allowed.has(k)) err(k, 'unknown field (charts have no lyrics or other extra fields)')

  if (c.schemaVersion !== 1) err('schemaVersion', 'must be 1')
  if (c.id !== undefined && (typeof c.id !== 'string' || !/^[a-z0-9-]+$/.test(c.id))) err('id', 'use lowercase letters, digits and dashes')
  for (const f of ['title', 'artist'] as const) if (typeof c[f] !== 'string' || !(c[f] as string).trim()) err(f, 'required text')
  if (typeof c.key !== 'string' || !/^[A-G][#b]?m?$/.test(c.key)) err('key', 'like "G", "F#m" or "Bb"')
  if (typeof c.tempo !== 'number' || c.tempo < 30 || c.tempo > 260) err('tempo', 'a number of beats per minute between 30 and 260')

  let beats = 4
  if (!isObj(c.timeSignature)) err('timeSignature', 'required, e.g. { "beats": 4, "unit": 4 }')
  else {
    const ts = c.timeSignature
    if (!Number.isInteger(ts.beats) || (ts.beats as number) < 2 || (ts.beats as number) > 12) err('timeSignature.beats', 'whole number 2–12')
    else beats = ts.beats as number
    if (![2, 4, 8].includes(ts.unit as number)) err('timeSignature.unit', 'must be 2, 4 or 8')
  }
  if (c.capo !== undefined && (!Number.isInteger(c.capo) || (c.capo as number) < 0 || (c.capo as number) > 12)) err('capo', 'whole number 0–12')
  if (!['beginner', 'intermediate', 'advanced'].includes(c.difficulty as string)) err('difficulty', 'beginner, intermediate or advanced')

  if (c.strumming !== undefined) {
    if (!isObj(c.strumming) || typeof c.strumming.pattern !== 'string' || !/^[DUdux.]+$/.test(c.strumming.pattern))
      err('strumming.pattern', 'use D, U, d, u, x and . only, e.g. "D.DU.UDU"')
    else if (c.strumming.subdivision !== undefined && ![8, 16].includes(c.strumming.subdivision as number)) err('strumming.subdivision', 'must be 8 or 16')
  }

  const chordsUsed = new Set<string>()
  if (!Array.isArray(c.sections) || c.sections.length === 0) err('sections', 'at least one section is required')
  else
    c.sections.forEach((s, i) => {
      const p = `sections[${i}]`
      if (!isObj(s)) return err(p, 'must be an object')
      if (!SECTION_TYPES.includes(s.type as SectionType)) err(`${p}.type`, `one of ${SECTION_TYPES.join(', ')}`)
      if (s.label !== undefined && typeof s.label !== 'string') err(`${p}.label`, 'must be text')
      if (s.repeat !== undefined && (!Number.isInteger(s.repeat) || (s.repeat as number) < 1)) err(`${p}.repeat`, 'whole number ≥ 1')
      for (const k of Object.keys(s)) if (!['type', 'label', 'repeat', 'bars'].includes(k)) err(`${p}.${k}`, 'unknown field')
      if (!Array.isArray(s.bars) || s.bars.length === 0) return err(`${p}.bars`, 'at least one bar')
      s.bars.forEach((bar, b) => {
        const bp = `${p}.bars[${b}]`
        if (!Array.isArray(bar)) return err(bp, 'each bar is a list of chords, one per beat')
        if (bar.length !== beats) err(bp, `has ${bar.length} beats, expected ${beats}`)
        bar.forEach((chord, k) => {
          if (typeof chord !== 'string' || !isValidChordSymbol(chord)) err(`${bp}[${k}]`, `"${String(chord)}" is not a chord I recognise`)
          else chordsUsed.add(chord)
        })
      })
    })

  if (c.simplified !== undefined) {
    if (!isObj(c.simplified) || !isObj(c.simplified.chordMap)) err('simplified.chordMap', 'required object, e.g. { "F#m": "Em" }')
    else {
      for (const [from, to] of Object.entries(c.simplified.chordMap)) {
        if (!chordsUsed.has(from)) err(`simplified.chordMap.${from}`, 'this chord is not used in the song')
        if (typeof to !== 'string' || !isValidChordSymbol(to)) err(`simplified.chordMap.${from}`, `"${String(to)}" is not a chord I recognise`)
      }
      const sc = c.simplified.capo
      if (sc !== undefined && (!Number.isInteger(sc) || (sc as number) < 0 || (sc as number) > 12)) err('simplified.capo', 'whole number 0–12')
    }
  }

  if (c.youtube !== undefined) {
    if (!isObj(c.youtube)) err('youtube', 'must be an object')
    else if (c.youtube.videoId !== undefined && (typeof c.youtube.videoId !== 'string' || !/^[A-Za-z0-9_-]{11}$/.test(c.youtube.videoId)))
      err('youtube.videoId', 'an 11-character YouTube video id')
  }

  if (errors.length) return { ok: false, errors }
  const chart = c as unknown as Chart
  return { ok: true, chart: { ...chart, id: chart.id ?? slugify(`${chart.artist} ${chart.title}`) } }
}

export function parseChartJson(text: string): ValidationResult {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch (e) {
    return { ok: false, errors: [`Not valid JSON: ${(e as Error).message}`] }
  }
  return validateChart(data)
}

/** Apply the simplified chord map (if requested). */
export function chordFor(chart: Chart, symbol: string, simplified: boolean): string {
  return simplified && chart.simplified ? (chart.simplified.chordMap[symbol] ?? symbol) : symbol
}

export function capoFor(chart: Chart, simplified: boolean): number {
  return simplified && chart.simplified?.capo !== undefined ? chart.simplified.capo : (chart.capo ?? 0)
}
