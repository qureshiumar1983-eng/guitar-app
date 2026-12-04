import type { ChordStat, LessonProgress, PracticeDay, Settings, SongProgress } from '../storage'

/**
 * The synced collections, the IndexedDB store each lives in, and how to merge
 * a local and a remote copy of the same record. Merges never lose progress:
 * best scores, completions and practice time only go up.
 */
export type CollectionName = 'settings' | 'lessonProgress' | 'songs' | 'videoSyncs' | 'chordStats' | 'songProgress' | 'practiceDays'

type Rec = { updatedAt?: number } & Record<string, unknown>

export interface CollectionDef {
  name: CollectionName
  store: 'kv' | 'lessonProgress' | 'songs' | 'videoSyncs' | 'chordStats' | 'songProgress' | 'practiceDays'
  /** Key path of the store; settings live in kv under a fixed key. */
  keyPath?: string
  merge: (local: Rec, remote: Rec) => Rec
}

const newer = (a: Rec, b: Rec): Rec => ((a.updatedAt ?? 0) >= (b.updatedAt ?? 0) ? a : b)
const stamp = (a: Rec, b: Rec) => Math.max(a.updatedAt ?? 0, b.updatedAt ?? 0)

export const COLLECTIONS: CollectionDef[] = [
  { name: 'settings', store: 'kv', merge: (l, r) => newer(l as Settings & Rec, r) },
  {
    name: 'lessonProgress',
    store: 'lessonProgress',
    keyPath: 'lessonId',
    merge: (l, r) => {
      const a = l as unknown as LessonProgress
      const b = r as unknown as LessonProgress
      const done = [a.completedAt, b.completedAt].filter((x): x is number => x !== undefined)
      return {
        ...a,
        completed: a.completed || b.completed,
        bestScore: Math.max(a.bestScore, b.bestScore),
        attempts: Math.max(a.attempts, b.attempts),
        completedAt: done.length ? Math.min(...done) : undefined,
        updatedAt: stamp(l, r),
      } as unknown as Rec
    },
  },
  { name: 'songs', store: 'songs', keyPath: 'id', merge: newer },
  { name: 'videoSyncs', store: 'videoSyncs', keyPath: 'key', merge: newer },
  {
    name: 'chordStats',
    store: 'chordStats',
    keyPath: 'chord',
    merge: (l, r) => {
      const a = l as unknown as ChordStat
      const b = r as unknown as ChordStat
      if (a.attempts !== b.attempts) return (a.attempts > b.attempts ? l : r)
      return newer(l, r)
    },
  },
  {
    name: 'songProgress',
    store: 'songProgress',
    keyPath: 'songId',
    merge: (l, r) => {
      const a = l as unknown as SongProgress
      const b = r as unknown as SongProgress
      return {
        ...a,
        plays: Math.max(a.plays, b.plays),
        bestAccuracy: Math.max(a.bestAccuracy, b.bestAccuracy),
        learned: a.learned || b.learned,
        lastPlayed: Math.max(a.lastPlayed, b.lastPlayed),
        updatedAt: stamp(l, r),
      } as unknown as Rec
    },
  },
  {
    name: 'practiceDays',
    store: 'practiceDays',
    keyPath: 'date',
    merge: (l, r) => {
      const a = l as unknown as PracticeDay
      const b = r as unknown as PracticeDay
      return { ...a, seconds: Math.max(a.seconds, b.seconds), updatedAt: stamp(l, r) } as unknown as Rec
    },
  },
]

export const collection = (name: string) => COLLECTIONS.find((c) => c.name === name)

export const SETTINGS_KEY = 'settings'

/** Deep equality for plain JSON records. */
export function sameRecord(a: unknown, b: unknown): boolean {
  return JSON.stringify(sortKeys(a)) === JSON.stringify(sortKeys(b))
}

function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys)
  if (v && typeof v === 'object')
    return Object.fromEntries(
      Object.entries(v as Record<string, unknown>)
        .filter(([, x]) => x !== undefined)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, x]) => [k, sortKeys(x)]),
    )
  return v
}
