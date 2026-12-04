import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import {
  DEFAULT_SETTINGS,
  type LessonProgress,
  type LessonProgressRepo,
  type Settings,
  type SettingsRepo,
  type SongRecord,
  type SongRepo,
  type Storage,
  type VideoSync,
  type VideoSyncRepo,
} from './types'

export interface GuitarDB extends DBSchema {
  kv: { key: string; value: unknown }
  lessonProgress: { key: string; value: LessonProgress }
  songs: { key: string; value: SongRecord }
  videoSyncs: { key: string; value: VideoSync }
}

export const DB_NAME = 'guitar-app'
const DB_VERSION = 3

export function openGuitarDb(name = DB_NAME): Promise<IDBPDatabase<GuitarDB>> {
  return openDB<GuitarDB>(name, DB_VERSION, {
    upgrade(db, oldVersion) {
      // Add a case per version bump; never edit earlier cases.
      if (oldVersion < 1) db.createObjectStore('kv')
      if (oldVersion < 2) db.createObjectStore('lessonProgress', { keyPath: 'lessonId' })
      if (oldVersion < 3) {
        db.createObjectStore('songs', { keyPath: 'id' })
        db.createObjectStore('videoSyncs', { keyPath: 'key' })
      }
    },
  })
}

type Db = Promise<IDBPDatabase<GuitarDB>>

class IdbSettingsRepo implements SettingsRepo {
  constructor(private readonly db: Db) {}

  async get(): Promise<Settings> {
    const stored = (await (await this.db).get('kv', 'settings')) as Partial<Settings> | undefined
    return { ...DEFAULT_SETTINGS, ...stored }
  }

  async update(patch: Partial<Settings>): Promise<Settings> {
    const next = { ...(await this.get()), ...patch, updatedAt: Date.now() }
    await (await this.db).put('kv', next, 'settings')
    return next
  }
}

class IdbLessonProgressRepo implements LessonProgressRepo {
  constructor(private readonly db: Db) {}

  async all(): Promise<LessonProgress[]> {
    return (await this.db).getAll('lessonProgress')
  }

  async get(lessonId: string): Promise<LessonProgress | undefined> {
    return (await this.db).get('lessonProgress', lessonId)
  }

  async recordAttempt(lessonId: string, score: number, passed: boolean): Promise<LessonProgress> {
    const db = await this.db
    const tx = db.transaction('lessonProgress', 'readwrite')
    const prev = await tx.store.get(lessonId)
    const now = Date.now()
    const next: LessonProgress = {
      lessonId,
      completed: (prev?.completed ?? false) || passed,
      bestScore: Math.max(prev?.bestScore ?? 0, Math.round(score)),
      attempts: (prev?.attempts ?? 0) + 1,
      completedAt: prev?.completedAt ?? (passed ? now : undefined),
      updatedAt: now,
    }
    await tx.store.put(next)
    await tx.done
    return next
  }
}

class IdbSongRepo implements SongRepo {
  constructor(private readonly db: Db) {}
  async all() {
    const songs = await (await this.db).getAll('songs')
    return songs.sort((a, b) => a.chart.title.localeCompare(b.chart.title))
  }
  async get(id: string) {
    return (await this.db).get('songs', id)
  }
  async put(song: SongRecord) {
    await (await this.db).put('songs', { ...song, updatedAt: Date.now() })
  }
  async remove(id: string) {
    await (await this.db).delete('songs', id)
  }
}

class IdbVideoSyncRepo implements VideoSyncRepo {
  constructor(private readonly db: Db) {}
  async get(songId: string, videoId: string) {
    return (await this.db).get('videoSyncs', `${songId}|${videoId}`)
  }
  async put(sync: Omit<VideoSync, 'key' | 'updatedAt'>) {
    const rec: VideoSync = { ...sync, key: `${sync.songId}|${sync.videoId}`, updatedAt: Date.now() }
    await (await this.db).put('videoSyncs', rec)
    return rec
  }
}

export function createIndexedDbStorage(name = DB_NAME): Storage {
  const db = openGuitarDb(name)
  return {
    settings: new IdbSettingsRepo(db),
    lessons: new IdbLessonProgressRepo(db),
    songs: new IdbSongRepo(db),
    syncs: new IdbVideoSyncRepo(db),
  }
}
