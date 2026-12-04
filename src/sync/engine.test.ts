import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { createIndexedDbStorage, openGuitarDb } from '../storage/indexeddb'
import { markAllPending, runSync, type SyncItem, type SyncTransport } from './engine'
import { withChangeTracking } from './tracking'

/** In-memory copy of the server's rules: newest updatedAt wins, per-user versions. */
function fakeServer() {
  const rows = new Map<string, SyncItem & { version: number }>()
  let version = 0
  const transport: SyncTransport = {
    async pull(since) {
      return { version, records: [...rows.values()].filter((r) => r.version > since).map(({ version: _, ...r }) => structuredClone(r)) }
    },
    async push(items) {
      version++
      for (const it of items) {
        const k = `${it.collection}\n${it.key}`
        const prev = rows.get(k)
        if (prev && prev.updatedAt > it.updatedAt) continue
        rows.set(k, { ...structuredClone(it), version })
      }
      return { version }
    },
  }
  return { transport, rows }
}

let n = 0
function device() {
  const name = `sync-${n++}`
  const db = openGuitarDb(name)
  return { db, store: withChangeTracking(createIndexedDbStorage(name, db), db) }
}

const chart = (id: string, title: string) =>
  ({ id, schemaVersion: 1, title, artist: 'A', key: 'G', tempo: 90, timeSignature: { beats: 4, unit: 4 }, difficulty: 'beginner', sections: [] }) as never

describe('sync engine', () => {
  it('moves data from one device to another', async () => {
    const server = fakeServer()
    const phone = device()
    const mac = device()
    await phone.store.songs.put({ id: 's1', chart: chart('s1', 'Song'), createdAt: 1, updatedAt: 1 })
    await phone.store.lessons.recordAttempt('b1', 90, true)
    await phone.store.practice.add(300, '2026-03-01')

    const r1 = await runSync(await phone.db, server.transport)
    expect(r1.pushed).toBe(3)
    expect(await (await phone.db).count('pending')).toBe(0)

    await runSync(await mac.db, server.transport)
    expect((await mac.store.songs.get('s1'))?.chart.title).toBe('Song')
    expect((await mac.store.lessons.get('b1'))?.completed).toBe(true)
    expect(await mac.store.practice.all()).toMatchObject([{ date: '2026-03-01', seconds: 300 }])
  })

  it('merges progress from both devices instead of overwriting', async () => {
    const server = fakeServer()
    const a = device()
    const b = device()
    await a.store.lessons.recordAttempt('b1', 95, true)
    await a.store.practice.add(600, '2026-03-01')
    await runSync(await a.db, server.transport)

    // B practised the same day and tried the same lesson, offline.
    await b.store.lessons.recordAttempt('b1', 60, false)
    await b.store.lessons.recordAttempt('b1', 70, false)
    await b.store.lessons.recordAttempt('b1', 75, false)
    await b.store.practice.add(900, '2026-03-01')
    await runSync(await b.db, server.transport)

    const lp = await b.store.lessons.get('b1')
    expect(lp).toMatchObject({ completed: true, bestScore: 95, attempts: 3 })
    expect((await b.store.practice.all())[0]!.seconds).toBe(900)

    // A picks up the merged result.
    await runSync(await a.db, server.transport)
    expect(await a.store.lessons.get('b1')).toMatchObject({ completed: true, bestScore: 95, attempts: 3 })
    expect((await a.store.practice.all())[0]!.seconds).toBe(900)
  })

  it('syncs deletes', async () => {
    const server = fakeServer()
    const a = device()
    const b = device()
    await a.store.songs.put({ id: 's1', chart: chart('s1', 'Song'), createdAt: 1, updatedAt: 1 })
    await runSync(await a.db, server.transport)
    await runSync(await b.db, server.transport)
    expect(await b.store.songs.get('s1')).toBeDefined()

    await a.store.songs.remove('s1')
    await runSync(await a.db, server.transport)
    await runSync(await b.db, server.transport)
    expect(await b.store.songs.get('s1')).toBeUndefined()
  })

  it('uploads existing data on first sign-in', async () => {
    const server = fakeServer()
    const name = `sync-${n++}`
    const db = openGuitarDb(name)
    const plain = createIndexedDbStorage(name, db) // written before sync existed: nothing pending
    await plain.chordStats.record([{ chord: 'G', correct: true }])
    await plain.settings.update({ a4: 442 })
    await markAllPending(await db)
    const r = await runSync(await db, server.transport)
    expect(r.pushed).toBe(2)
    expect([...server.rows.keys()].sort()).toEqual(['chordStats\nG', 'settings\nsettings'])
  })

  it('pulls only what changed since last time', async () => {
    const server = fakeServer()
    const a = device()
    await a.store.practice.add(60, '2026-03-01')
    await runSync(await a.db, server.transport)
    const again = await runSync(await a.db, server.transport)
    expect(again).toMatchObject({ pulled: 0, pushed: 0 })
  })
})
