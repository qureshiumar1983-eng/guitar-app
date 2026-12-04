import { useEffect, useState } from 'react'
import { chordAccuracy, lastDays, practiceStreak, type ChordAccuracy, type DayMinutes } from '../../progress/stats'
import { storage, type SongProgress, type SongRecord } from '../../storage'
import { useRemoteChanges } from '../../sync/SyncProvider'

export interface Dashboard {
  streak: number
  week: DayMinutes[]
  weekMinutes: number
  chords: ChordAccuracy[]
  recent: { song: SongRecord; progress: SongProgress }[]
  songsLearned: number
}

export function useDashboard(): Dashboard | null {
  const [data, setData] = useState<Dashboard | null>(null)
  const remote = useRemoteChanges()
  useEffect(() => {
    let alive = true
    const s = storage()
    void Promise.all([s.practice.all(), s.chordStats.all(), s.songProgress.all(), s.songs.all()]).then(([days, stats, progress, songs]) => {
      if (!alive) return
      const byId = new Map(songs.map((x) => [x.id, x]))
      const week = lastDays(days)
      const recent = progress
        .filter((p) => byId.has(p.songId))
        .sort((a, b) => b.lastPlayed - a.lastPlayed)
        .slice(0, 3)
        .map((p) => ({ song: byId.get(p.songId)!, progress: p }))
      setData({
        streak: practiceStreak(days),
        week,
        weekMinutes: week.reduce((n, d) => n + d.minutes, 0),
        chords: chordAccuracy(stats),
        recent,
        songsLearned: progress.filter((p) => p.learned && byId.has(p.songId)).length,
      })
    })
    return () => {
      alive = false
    }
  }, [remote])
  return data
}
