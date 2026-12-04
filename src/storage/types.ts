/**
 * Storage interfaces. The UI depends only on these, so the IndexedDB
 * implementation can be wrapped by one that syncs with the API (phase 5)
 * without touching screens. Every record carries `updatedAt` (ms) for sync.
 */
import type { Level } from '../content/types'
import type { Chart } from '../songs/chart'

export type ThemePreference = 'system' | 'light' | 'dark'

export interface Settings {
  theme: ThemePreference
  /** Reference pitch for A4 in Hz. */
  a4: number
  /** Levels opened early with "unlock anyway". */
  unlockedLevels: Level[]
  updatedAt?: number
}

export const DEFAULT_SETTINGS: Settings = { theme: 'system', a4: 440, unlockedLevels: [] }

export interface SettingsRepo {
  get(): Promise<Settings>
  update(patch: Partial<Settings>): Promise<Settings>
}

export interface LessonProgress {
  lessonId: string
  completed: boolean
  bestScore: number
  attempts: number
  completedAt?: number
  updatedAt: number
}

export interface LessonProgressRepo {
  all(): Promise<LessonProgress[]>
  get(lessonId: string): Promise<LessonProgress | undefined>
  /** Records an attempt; keeps the best score; completion is sticky. */
  recordAttempt(lessonId: string, score: number, passed: boolean): Promise<LessonProgress>
}

export interface SongRecord {
  id: string
  chart: Chart & { id: string }
  /** The video chosen for play-along. */
  videoId?: string
  videoTitle?: string
  /** Show the simplified beginner chords. */
  simplified?: boolean
  createdAt: number
  updatedAt: number
}

export interface SongRepo {
  all(): Promise<SongRecord[]>
  get(id: string): Promise<SongRecord | undefined>
  put(song: SongRecord): Promise<void>
  remove(id: string): Promise<void>
}

/** Per-video timing found with tap sync. */
export interface VideoSync {
  key: string // `${songId}|${videoId}`
  songId: string
  videoId: string
  offsetSec: number
  bpm: number
  updatedAt: number
}

export interface VideoSyncRepo {
  get(songId: string, videoId: string): Promise<VideoSync | undefined>
  put(sync: Omit<VideoSync, 'key' | 'updatedAt'>): Promise<VideoSync>
}

/** How often a chord was played right, from lessons and song listening. Keyed by chord symbol (shape name). */
export interface ChordStat {
  chord: string
  attempts: number
  correct: number
  updatedAt: number
}

export interface ChordStatRepo {
  all(): Promise<ChordStat[]>
  record(results: { chord: string; correct: boolean }[]): Promise<void>
}

export interface SongProgress {
  songId: string
  plays: number
  /** Best listening accuracy, 0-100. */
  bestAccuracy: number
  /** Played at full speed with at least 80% right over 30+ chords. */
  learned: boolean
  lastPlayed: number
  updatedAt: number
}

export interface SongRun {
  /** Percent right, 0-100; undefined when not listening. */
  accuracy?: number
  /** Number of graded chords. */
  graded: number
  speed: number
}

export interface SongProgressRepo {
  all(): Promise<SongProgress[]>
  get(songId: string): Promise<SongProgress | undefined>
  recordRun(songId: string, run: SongRun): Promise<SongProgress>
}

/** Practice time per local day. */
export interface PracticeDay {
  date: string // YYYY-MM-DD, local time
  seconds: number
  updatedAt: number
}

export interface PracticeRepo {
  all(): Promise<PracticeDay[]>
  add(seconds: number, date?: string): Promise<void>
}

export interface Storage {
  settings: SettingsRepo
  lessons: LessonProgressRepo
  songs: SongRepo
  syncs: VideoSyncRepo
  chordStats: ChordStatRepo
  songProgress: SongProgressRepo
  practice: PracticeRepo
}

/** Local calendar date as YYYY-MM-DD. */
export function localDate(d = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export const LEARNED_MIN_GRADED = 30
export const LEARNED_MIN_ACCURACY = 80
