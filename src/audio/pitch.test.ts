import { describe, expect, it } from 'vitest'
import { MedianSmoother, PitchTracker } from './pitch'

const SR = 48000
const N = 4096

/** A guitar-like tone: fundamental plus decaying harmonics. */
function tone(freq: number, amp = 0.3): Float32Array<ArrayBuffer> {
  const out = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    const t = i / SR
    let v = 0
    for (let h = 1; h <= 6; h++) v += Math.sin(2 * Math.PI * freq * h * t) / (h * 1.3)
    out[i] = v * amp
  }
  return out
}

describe('PitchTracker', () => {
  const tracker = new PitchTracker(SR, N)

  it.each([82.41, 110, 146.83, 196, 246.94, 329.63])('detects open string %d Hz within 2 cents', (f) => {
    const r = tracker.analyse(tone(f))
    expect(r).not.toBeNull()
    expect(Math.abs(1200 * Math.log2(r!.freq / f))).toBeLessThan(2)
  })

  it('detects a slightly flat A', () => {
    const r = tracker.analyse(tone(108))
    expect(r!.freq).toBeCloseTo(108, 0)
  })

  it('ignores silence and noise', () => {
    expect(tracker.analyse(new Float32Array(N))).toBeNull()
    const noise = new Float32Array(N).map(() => (Math.random() * 2 - 1) * 0.2)
    expect(tracker.analyse(noise)).toBeNull()
  })
})

describe('MedianSmoother', () => {
  it('rejects a single outlier', () => {
    const s = new MedianSmoother(5)
    ;[110, 110.2, 220, 110.1].forEach((v) => s.push(v))
    expect(s.push(110)).toBeCloseTo(110.1)
  })
})
