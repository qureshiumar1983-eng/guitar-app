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
  type ChordStat,
  type ChordStatRepo,
  type PracticeDay,
  type PracticeRepo,
  type SongProgress,
  type SongProgressRepo,
  type SongRun,
  type VideoSync,
  LEARNED_MIN_ACCURACY,
  LEARNED_MIN_GRADED,
  localDate,
  type VideoSyncRepo,
} from './types'

export interface GuitarDB extends DBSchema {
  kv: { key: string; value: unknown }
  lessonProgress: { key: string; value: LessonProgress }
  songs: { key: string; value: SongRecord }
  videoSyncs: { key: string; value: VideoSync }
  chordStats: { key: string; value: ChordStat }
  songProgress: { key: string; value: SongProgress }
  practiceDays: { key: string; value: PracticeDay }
  /** Records changed locally and not yet sent to the sync server. */
  pending: { key: string; value: PendingChange }
}

export interface PendingChange {
  id: string // `${collection}\n${key}`
  collection: string
  key: string
  deleted: boolean
  /** When it was marked; lets sync clear only marks it has sent. */
  at: number
}

export const DB_NAME = 'guitar-app'
const DB_VERSION = 5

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
      if (oldVersion < 4) {
        db.createObjectStore('chordStats', { keyPath: 'chord' })
        db.createObjectStore('songProgress', { keyPath: 'songId' })
        db.createObjectStore('practiceDays', { keyPath: 'date' })
      }
      if (oldVersion < 5) db.createObjectStore('pending', { keyPath: 'id' })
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

class IdbChordStatRepo implements ChordStatRepo {
  constructor(private readonly db: Db) {}
  async all() {
    return (await this.db).getAll('chordStats')
  }
  async record(results: { chord: string; correct: boolean }[]) {
    if (results.length === 0) return
    const tx = (await this.db).transaction('chordStats', 'readwrite')
    const now = Date.now()
    const merged = new Map<string, ChordStat>()
    for (const r of results) {
      const prev = merged.get(r.chord) ?? (await tx.store.get(r.chord)) ?? { chord: r.chord, attempts: 0, correct: 0, updatedAt: now }
      merged.set(r.chord, { ...prev, attempts: prev.attempts + 1, correct: prev.correct + (r.correct ? 1 : 0), updatedAt: now })
    }
    await Promise.all([...merged.values()].map((v) => tx.store.put(v)))
    await tx.done
  }
}

class IdbSongProgressRepo implements SongProgressRepo {
  constructor(private readonly db: Db) {}
  async all() {
    return (await this.db).getAll('songProgress')
  }
  async get(songId: string) {
    return (await this.db).get('songProgress', songId)
  }
  async recordRun(songId: string, run: SongRun) {
    const tx = (await this.db).transaction('songProgress', 'readwrite')
    const prev = await tx.store.get(songId)
    const now = Date.now()
    const acc = run.accuracy ?? 0
    const learnedNow = run.accuracy !== undefined && run.speed >= 1 && run.graded >= LEARNED_MIN_GRADED && acc >= LEARNED_MIN_ACCURACY
    const next: SongProgress = {
      songId,
      plays: (prev?.plays ?? 0) + 1,
      bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, Math.round(acc)),
      learned: (prev?.learned ?? false) || learnedNow,
      lastPlayed: now,
      updatedAt: now,
    }
    await tx.store.put(next)
    await tx.done
    return next
  }
}

class IdbPracticeRepo implements PracticeRepo {
  constructor(private readonly db: Db) {}
  async all() {
    return (await this.db).getAll('practiceDays')
  }
  async add(seconds: number, date = localDate()) {
    if (seconds <= 0) return
    const tx = (await this.db).transaction('practiceDays', 'readwrite')
    const prev = await tx.store.get(date)
    await tx.store.put({ date, seconds: (prev?.seconds ?? 0) + seconds, updatedAt: Date.now() })
    await tx.done
  }
}

export function createIndexedDbStorage(name = DB_NAME, db: Db = openGuitarDb(name)): Storage {
  return {
    settings: new IdbSettingsRepo(db),
    lessons: new IdbLessonProgressRepo(db),
    songs: new IdbSongRepo(db),
    syncs: new IdbVideoSyncRepo(db),
    chordStats: new IdbChordStatRepo(db),
    songProgress: new IdbSongProgressRepo(db),
    practice: new IdbPracticeRepo(db),
  }
}
