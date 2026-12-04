import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { createIndexedDbStorage } from './indexeddb'

let n = 0
const fresh = () => createIndexedDbStorage(`test-${n++}`)

describe('IndexedDB storage', () => {
  it('returns default settings and saves changes', async () => {
    const s = fresh()
    expect((await s.settings.get()).a4).toBe(440)
    await s.settings.update({ a4: 442 })
    expect((await s.settings.get()).a4).toBe(442)
  })

  it('keeps the best lesson score and sticky completion', async () => {
    const s = fresh()
    await s.lessons.recordAttempt('b1', 90, true)
    const p = await s.lessons.recordAttempt('b1', 40, false)
    expect(p).toMatchObject({ completed: true, bestScore: 90, attempts: 2 })
    expect(await s.lessons.all()).toHaveLength(1)
  })
})
