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

describe('songs and syncs', () => {
  it('stores songs and per-video sync', async () => {
    const s = fresh()
    const chart = { schemaVersion: 1, id: 'x', title: 'X', artist: 'Y', key: 'G', tempo: 90, timeSignature: { beats: 4, unit: 4 }, difficulty: 'beginner', sections: [] } as never
    await s.songs.put({ id: 'x', chart, createdAt: 1, updatedAt: 1 })
    expect((await s.songs.all()).map((x) => x.id)).toEqual(['x'])
    await s.syncs.put({ songId: 'x', videoId: 'abcdefghijk', offsetSec: 1.5, bpm: 91 })
    expect(await s.syncs.get('x', 'abcdefghijk')).toMatchObject({ offsetSec: 1.5, bpm: 91 })
    await s.songs.remove('x')
    expect(await s.songs.all()).toHaveLength(0)
  })
})
