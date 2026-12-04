import { useCallback, useEffect, useRef, useState } from 'react'
import { Listener, type ListenFrame } from '../../audio/listener'
import { MicAccessError, type MicError } from '../../audio/mic'

/**
 * Opens the mic and forwards frames to the latest `onFrame`.
 * `muteFor(ms)` ignores input briefly, e.g. while the app plays a demo.
 */
export function useListener(onFrame: (f: ListenFrame) => void) {
  const [listening, setListening] = useState(false)
  const [error, setError] = useState<MicError | null>(null)
  const listener = useRef<Listener | null>(null)
  const handler = useRef(onFrame)
  const mutedUntil = useRef(0)
  handler.current = onFrame

  const start = useCallback(async () => {
    setError(null)
    try {
      listener.current ??= new Listener()
      await listener.current.start((f) => {
        if (performance.now() < mutedUntil.current) return
        handler.current(f)
      })
      setListening(true)
    } catch (e) {
      setError(e instanceof MicAccessError ? e.reason : 'unavailable')
    }
  }, [])

  const stop = useCallback(() => {
    listener.current?.stop()
    setListening(false)
  }, [])

  const muteFor = useCallback((ms: number) => {
    mutedUntil.current = performance.now() + ms
  }, [])

  useEffect(() => () => listener.current?.stop(), [])

  return { listening, error, start, stop, muteFor }
}

export const MIC_ERRORS: Record<MicError, string> = {
  denied: 'Microphone access is blocked. In Safari tap “aA” › Website Settings › Microphone › Allow, then try again.',
  insecure: 'The microphone needs HTTPS or localhost. See the README for phone setup.',
  unavailable: 'No microphone found, or another app is using it.',
}
