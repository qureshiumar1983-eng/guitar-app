import { useEffect, useRef, useState } from 'react'
import { createPracticeClock } from '../../songs/practiceClock'
import { createVideoPlayer, type PlayerStatus, type VideoController } from '../../songs/ytPlayer'

/** Creates a YouTube player in `host` (or a click-track clock when videoId is null). */
export function useVideo(videoId: string | null, practice: { bpm: number; beatsPerBar: number }) {
  const host = useRef<HTMLDivElement>(null)
  const [controller, setController] = useState<VideoController | null>(null)
  const [status, setStatus] = useState<PlayerStatus>('loading')
  const [error, setError] = useState<{ message: string; blocked: boolean } | null>(null)

  useEffect(() => {
    let disposed = false
    let ctl: VideoController | null = null
    setError(null)
    setStatus('loading')

    if (!videoId) {
      ctl = createPracticeClock(practice.bpm, practice.beatsPerBar, setStatus)
      setController(ctl)
      return () => ctl?.destroy()
    }

    // The IFrame API replaces the element it is given; give it a fresh child.
    const mount = document.createElement('div')
    host.current?.replaceChildren(mount)
    createVideoPlayer(mount, videoId, (s, err) => {
      if (disposed) return
      setStatus(s)
      if (err) setError(err)
    })
      .then((c) => {
        if (disposed) c.destroy()
        else {
          ctl = c
          setController(c)
        }
      })
      .catch((e: Error) => !disposed && (setStatus('error'), setError({ message: e.message, blocked: false })))

    return () => {
      disposed = true
      ctl?.destroy()
      setController(null)
    }
  }, [videoId, practice.bpm, practice.beatsPerBar])

  return { host, controller, status, error }
}
