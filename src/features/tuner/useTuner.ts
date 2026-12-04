import { useCallback, useEffect, useRef, useState } from 'react'
import { MicAccessError, openMic, type MicError, type MicInput } from '../../audio/mic'
import { MedianSmoother, PitchTracker } from '../../audio/pitch'
import { getAudioContext } from '../../audio/context'
import type { GuitarString } from '../../music/tuning'
import { evaluate, type TuningResult } from './tuning-logic'

export type TunerStatus = 'idle' | 'starting' | 'listening' | 'error'

const HOLD_MS = 600

export function useTuner(lockedString: GuitarString | null, a4: number) {
  const [status, setStatus] = useState<TunerStatus>('idle')
  const [error, setError] = useState<MicError | null>(null)
  const [result, setResult] = useState<TuningResult | null>(null)
  const [stale, setStale] = useState(true)
  const [tuned, setTuned] = useState<Set<number>>(new Set())

  const mic = useRef<MicInput | null>(null)
  const raf = useRef(0)
  const locked = useRef(lockedString)
  const a4Ref = useRef(a4)
  locked.current = lockedString
  a4Ref.current = a4

  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current)
    mic.current?.stop()
    mic.current = null
    setStatus('idle')
    setResult(null)
  }, [])

  const start = useCallback(async () => {
    setStatus('starting')
    setError(null)
    try {
      const input = await openMic(4096)
      mic.current = input
      const tracker = new PitchTracker(getAudioContext().sampleRate, input.analyser.fftSize)
      const smoother = new MedianSmoother(5)
      let lastHeard = 0
      let inTuneSince = 0
      setStatus('listening')

      const tick = (now: number) => {
        const reading = tracker.readAnalyser(input.analyser)
        if (reading) {
          const freq = smoother.push(reading.freq)
          const r = evaluate(freq, locked.current, a4Ref.current)
          lastHeard = now
          setResult(r)
          setStale(false)
          if (r.direction === 'in-tune') {
            inTuneSince ||= now
            if (now - inTuneSince > HOLD_MS) {
              setTuned((prev) => (prev.has(r.target.number) ? prev : new Set(prev).add(r.target.number)))
            }
          } else {
            inTuneSince = 0
          }
        } else if (now - lastHeard > 450) {
          smoother.reset()
          inTuneSince = 0
          setStale(true)
        }
        raf.current = requestAnimationFrame(tick)
      }
      raf.current = requestAnimationFrame(tick)
    } catch (e) {
      setError(e instanceof MicAccessError ? e.reason : 'unavailable')
      setStatus('error')
    }
  }, [])

  useEffect(() => stop, [stop])

  return { status, error, result, stale, tuned, start, stop }
}
