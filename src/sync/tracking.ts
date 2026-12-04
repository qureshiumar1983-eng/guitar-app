import type { IDBPDatabase } from 'idb'
import type { GuitarDB } from '../storage/indexeddb'
import { localDate, type Storage } from '../storage/types'
import type { CollectionName } from './collections'

export const LOCAL_CHANGE_EVENT = 'guitar:local-change'

export async function markPending(db: IDBPDatabase<GuitarDB>, collection: CollectionName, key: string, deleted = false): Promise<void> {
  await db.put('pending', { id: `${collection}\n${key}`, collection, key, deleted, at: Date.now() })
}

/**
 * Wraps storage so every write is remembered for the next sync.
 * Screens keep using the same Storage interface.
 */
export function withChangeTracking(inner: Storage, db: Promise<IDBPDatabase<GuitarDB>>): Storage {
  const mark = async (collection: CollectionName, keys: string[], deleted = false) => {
    const d = await db
    await Promise.all(keys.map((k) => markPending(d, collection, k, deleted)))
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(LOCAL_CHANGE_EVENT))
  }
  const after = <T>(p: Promise<T>, fn: (v: T) => Promise<void>): Promise<T> => p.then(async (v) => (await fn(v), v))

  return {
    settings: {
      get: () => inner.settings.get(),
      update: (patch) => after(inner.settings.update(patch), () => mark('settings', ['settings'])),
    },
    lessons: {
      all: () => inner.lessons.all(),
      get: (id) => inner.lessons.get(id),
      recordAttempt: (id, score, passed) => after(inner.lessons.recordAttempt(id, score, passed), () => mark('lessonProgress', [id])),
    },
    songs: {
      all: () => inner.songs.all(),
      get: (id) => inner.songs.get(id),
      put: (song) => after(inner.songs.put(song), () => mark('songs', [song.id])),
      remove: (id) => after(inner.songs.remove(id), () => mark('songs', [id], true)),
    },
    syncs: {
      get: (s, v) => inner.syncs.get(s, v),
      put: (sync) => after(inner.syncs.put(sync), (r) => mark('videoSyncs', [r.key])),
    },
    chordStats: {
      all: () => inner.chordStats.all(),
      record: (results) => after(inner.chordStats.record(results), () => mark('chordStats', [...new Set(results.map((r) => r.chord))])),
    },
    songProgress: {
      all: () => inner.songProgress.all(),
      get: (id) => inner.songProgress.get(id),
      recordRun: (id, run) => after(inner.songProgress.recordRun(id, run), () => mark('songProgress', [id])),
    },
    practice: {
      all: () => inner.practice.all(),
      add: (seconds, date = localDate()) => after(inner.practice.add(seconds, date), () => (seconds > 0 ? mark('practiceDays', [date]) : Promise.resolve())),
    },
  }
}
