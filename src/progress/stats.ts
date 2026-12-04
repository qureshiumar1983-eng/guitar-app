import { localDate, type ChordStat, type PracticeDay } from '../storage'

/** A day counts towards the streak after a minute of practice. */
export const STREAK_MIN_SECONDS = 60

function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  return localDate(new Date(y, m - 1, d + n))
}

/**
 * Consecutive practice days ending today, or yesterday if today has no
 * practice yet (so the streak doesn't look broken first thing in the morning).
 */
export function practiceStreak(days: PracticeDay[], today = localDate()): number {
  const done = new Set(days.filter((d) => d.seconds >= STREAK_MIN_SECONDS).map((d) => d.date))
  let day = done.has(today) ? today : addDays(today, -1)
  let n = 0
  while (done.has(day)) {
    n++
    day = addDays(day, -1)
  }
  return n
}

export interface DayMinutes {
  date: string
  /** Short weekday, e.g. "Mon". */
  label: string
  minutes: number
}

/** The last `n` days, oldest first, including days with no practice. */
export function lastDays(days: PracticeDay[], n = 7, today = localDate()): DayMinutes[] {
  const byDate = new Map(days.map((d) => [d.date, d.seconds]))
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(today, i - (n - 1))
    const [y, m, d] = date.split('-').map(Number) as [number, number, number]
    const label = new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short' })
    return { date, label, minutes: Math.round((byDate.get(date) ?? 0) / 60) }
  })
}

export interface ChordAccuracy {
  chord: string
  attempts: number
  /** 0-100 */
  accuracy: number
}

/** Chords with enough attempts to judge, weakest first. */
export function chordAccuracy(stats: ChordStat[], minAttempts = 3): ChordAccuracy[] {
  return stats
    .filter((s) => s.attempts >= minAttempts)
    .map((s) => ({ chord: s.chord, attempts: s.attempts, accuracy: Math.round((s.correct / s.attempts) * 100) }))
    .sort((a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts || a.chord.localeCompare(b.chord))
}
