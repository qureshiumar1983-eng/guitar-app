import { CHORDS, type ChordShape } from '../music/chords'

const ROOTS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** Intervals for common chord qualities (semitones above the root). */
const QUALITIES: Record<string, number[]> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  '5': [0, 7],
  '7': [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  sus: [0, 5, 7],
  add9: [0, 4, 7, 2],
  '6': [0, 4, 7, 9],
  m6: [0, 3, 7, 9],
  '9': [0, 4, 7, 10, 2],
  dim: [0, 3, 6],
  aug: [0, 4, 8],
  m7b5: [0, 3, 6, 10],
  dim7: [0, 3, 6, 9],
  '7sus4': [0, 5, 7, 10],
}

export interface ParsedChord {
  root: number
  quality: string
  bass?: number
  /** Pitch classes sounded. */
  pcs: number[]
  /** Canonical spelling, e.g. "F#m7" or "D/F#". */
  symbol: string
}

const SYMBOL_RE = /^([A-G])([#b♯♭]?)([a-z0-9]*)(?:\/([A-G])([#b♯♭]?))?$/

function acc(a: string): number {
  return a === '#' || a === '♯' ? 1 : a === 'b' || a === '♭' ? -1 : 0
}

/** Parses symbols like "G", "F#m", "Bbmaj7", "Cadd9", "D/F#". Returns null for "N.C." or unknown. */
export function parseChord(symbol: string): ParsedChord | null {
  const s = symbol.trim().replace('min', 'm').replace('M7', 'maj7').replace('Δ', 'maj7')
  const m = SYMBOL_RE.exec(s)
  if (!m) return null
  const [, r, a, q = '', br, ba] = m
  const intervals = QUALITIES[q]
  if (!intervals) return null
  const root = (ROOTS[r!]! + acc(a!) + 12) % 12
  const bass = br ? (ROOTS[br]! + acc(ba ?? '') + 12) % 12 : undefined
  const pcs = [...new Set([...intervals.map((i) => (root + i) % 12), ...(bass !== undefined ? [bass] : [])])]
  const norm = (x: string) => x.replace('♯', '#').replace('♭', 'b')
  return { root, quality: q, bass, pcs, symbol: `${r}${norm(a!)}${q}${br ? `/${br}${norm(ba ?? '')}` : ''}` }
}

export function isNoChord(symbol: string): boolean {
  return /^(N\.?C\.?|-|x)$/i.test(symbol.trim())
}

export function isValidChordSymbol(symbol: string): boolean {
  return isNoChord(symbol) || parseChord(symbol) !== null
}

/** Library lookup by sound: same root and quality (enharmonics match, slash bass ignored). */
const byKey = new Map<string, ChordShape>()
for (const c of CHORDS) {
  const p = parseChord(c.name.replace(' (easy)', ''))
  if (!p) continue
  const key = `${p.root}:${p.quality}`
  // Prefer the full shape over the "easy" variant for the canonical lookup.
  if (!byKey.has(key) || byKey.get(key)!.id.endsWith('-easy')) byKey.set(key, c)
}

export function shapeFor(symbol: string): ChordShape | undefined {
  const p = parseChord(symbol)
  return p ? byKey.get(`${p.root}:${p.quality}`) : undefined
}

/** Pretty display: sharps and flats as symbols. */
export function displayChord(symbol: string): string {
  return symbol.replace(/([A-G])#/g, '$1♯').replace(/([A-G])b/g, '$1♭')
}

/** Canonical key for per-chord stats, so "F♯m", "F#m" and "F (easy)" group with their chord. */
export function chordKey(symbol: string): string {
  const s = symbol.replace(' (easy)', '')
  return parseChord(s)?.symbol ?? s
}
