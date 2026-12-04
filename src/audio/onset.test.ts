import { describe, expect, it } from 'vitest'
import { OnsetDetector } from './onset'

describe('OnsetDetector', () => {
  it('finds each strum in a decaying sequence', () => {
    const d = new OnsetDetector()
    const strums = [0, 500, 1000, 1500]
    const found: number[] = []
    for (let t = 0; t < 2000; t += 16) {
      const since = Math.min(...strums.filter((s) => s <= t).map((s) => t - s))
      const level = 0.002 + (Number.isFinite(since) ? 0.3 * Math.exp(-since / 150) : 0)
      if (d.push(level, t)) found.push(t)
    }
    expect(found).toHaveLength(4)
    found.forEach((t, i) => expect(Math.abs(t - strums[i]!)).toBeLessThanOrEqual(16))
  })

  it('ignores steady noise', () => {
    const d = new OnsetDetector()
    let count = 0
    for (let t = 0; t < 3000; t += 16) if (d.push(0.02 + Math.random() * 0.004, t)) count++
    expect(count).toBeLessThanOrEqual(1)
  })
})
