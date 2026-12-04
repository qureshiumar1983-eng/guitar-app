import { useCallback, useEffect, useState } from 'react'
import { storage, type SongRecord, type VideoSync } from '../../storage'

export function useSong(id: string) {
  const [song, setSong] = useState<SongRecord | null | undefined>(undefined)
  const [sync, setSync] = useState<VideoSync | undefined>(undefined)

  const reload = useCallback(async () => {
    // Load both before rendering, so screens never see a song without its sync.
    const s = (await storage().songs.get(id)) ?? null
    const sy = s?.videoId ? await storage().syncs.get(s.id, s.videoId) : undefined
    setSync(sy)
    setSong(s)
  }, [id])

  useEffect(() => {
    void reload()
  }, [reload])

  const save = useCallback(async (next: SongRecord) => {
    await storage().songs.put(next)
    const sy = next.videoId ? await storage().syncs.get(next.id, next.videoId) : undefined
    setSync(sy)
    setSong(next)
  }, [])

  return { song, sync, save, reload }
}
