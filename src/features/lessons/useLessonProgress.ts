import { useCallback, useEffect, useState } from 'react'
import { LESSONS, lessonsFor } from '../../content/lessons'
import { LEVELS, type Level } from '../../content/types'
import { storage, type LessonProgress } from '../../storage'
import { useRemoteChanges } from '../../sync/SyncProvider'

export function useLessonProgress() {
  const [progress, setProgress] = useState<Map<string, LessonProgress>>(new Map())
  const [unlocked, setUnlocked] = useState<Level[]>([])
  const [loaded, setLoaded] = useState(false)

  const reload = useCallback(async () => {
    const [all, settings] = await Promise.all([storage().lessons.all(), storage().settings.get()])
    setProgress(new Map(all.map((p) => [p.lessonId, p])))
    setUnlocked(settings.unlockedLevels)
    setLoaded(true)
  }, [])

  const remote = useRemoteChanges()
  useEffect(() => {
    void reload()
  }, [reload, remote])

  const completedIn = (level: Level) => lessonsFor(level).filter((l) => progress.get(l.id)?.completed).length

  /** A level opens when most of the previous one is done, or when unlocked by hand. */
  const isUnlocked = (level: Level) => {
    const i = LEVELS.findIndex((l) => l.id === level)
    if (i === 0 || unlocked.includes(level)) return true
    const prev = LEVELS[i - 1]!.id
    return completedIn(prev) >= Math.ceil(lessonsFor(prev).length * 0.6)
  }

  const unlock = async (level: Level) => {
    await storage().settings.update({ unlockedLevels: [...new Set([...unlocked, level])] })
    await reload()
  }

  const nextUp = LESSONS.find((l) => !progress.get(l.id)?.completed && isUnlocked(l.level))

  return { progress, loaded, completedIn, isUnlocked, unlock, nextUp, reload }
}
