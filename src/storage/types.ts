/**
 * Storage interfaces. The UI depends only on these, so the IndexedDB
 * implementation can be wrapped by one that syncs with the API (phase 5)
 * without touching screens. Every record carries `updatedAt` (ms) for sync.
 */
import type { Level } from '../content/types'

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

export interface Storage {
  settings: SettingsRepo
  lessons: LessonProgressRepo
}
