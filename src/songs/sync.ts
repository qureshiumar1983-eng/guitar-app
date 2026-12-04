/**
 * Fits tempo and offset from beat taps (media-time seconds).
 * Taps may skip a beat; each tap is assigned to the nearest beat
 * number using the median interval, then a least-squares line is fitted.
 */
export interface SyncFit {
  offsetSec: number
  bpm: number
  /** Root-mean-square tap error in ms: below ~40 is a good fit. */
  errorMs: number
  taps: number
}

export function fitTaps(taps: number[], chartBpm?: number): SyncFit | null {
  if (taps.length < 4) return null
  const sorted = [...taps].sort((a, b) => a - b)
  const intervals = sorted.slice(1).map((t, i) => t - sorted[i]!).filter((d) => d > 0.15)
  if (intervals.length < 3) return null
  const med = [...intervals].sort((a, b) => a - b)[Math.floor(intervals.length / 2)]!

  const idx = sorted.map((t) => Math.round((t - sorted[0]!) / med))
  const n = sorted.length
  const mx = idx.reduce((a, b) => a + b, 0) / n
  const my = sorted.reduce((a, b) => a + b, 0) / n
  let sxy = 0
  let sxx = 0
  for (let i = 0; i < n; i++) {
    sxy += (idx[i]! - mx) * (sorted[i]! - my)
    sxx += (idx[i]! - mx) ** 2
  }
  if (sxx === 0) return null
  let period = sxy / sxx
  let offset = my - period * mx
  const err = Math.sqrt(sorted.reduce((s, t, i) => s + (t - (offset + period * idx[i]!)) ** 2, 0) / n) * 1000

  // Tapping every other beat (or twice per beat) is common; snap to the chart's tempo family.
  let bpm = 60 / period
  if (chartBpm) {
    for (const k of [2, 0.5]) {
      const alt = bpm * k
      if (Math.abs(alt - chartBpm) / chartBpm < 0.12 && Math.abs(bpm - chartBpm) / chartBpm > 0.25) {
        bpm = alt
        period = 60 / bpm
      }
    }
  }
  offset = Math.max(0, offset)
  return { offsetSec: offset, bpm, errorMs: Math.round(err), taps: n }
}
