import { getAudioContext, setAudioSession, unlockAudio } from './context'

export interface MicInput {
  analyser: AnalyserNode
  stop: () => void
}

export type MicError = 'denied' | 'insecure' | 'unavailable'

export class MicAccessError extends Error {
  constructor(public readonly reason: MicError) {
    super(reason)
  }
}

/**
 * Open the microphone with processing turned off: echo cancellation,
 * noise suppression and auto gain all distort a guitar's pitch and level.
 */
export async function openMic(fftSize = 4096): Promise<MicInput> {
  if (!window.isSecureContext) throw new MicAccessError('insecure')
  if (!navigator.mediaDevices?.getUserMedia) throw new MicAccessError('unavailable')

  setAudioSession('play-and-record')
  // Resume the context first, still inside the user's tap (iOS requirement).
  await unlockAudio()

  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      video: false,
    })
  } catch (e) {
    const name = (e as DOMException)?.name
    throw new MicAccessError(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'unavailable')
  }

  const ctx = getAudioContext()
  if (ctx.state !== 'running') await ctx.resume()
  const source = ctx.createMediaStreamSource(stream)
  const analyser = ctx.createAnalyser()
  analyser.fftSize = fftSize
  analyser.smoothingTimeConstant = 0
  source.connect(analyser)

  return {
    analyser,
    stop: () => {
      source.disconnect()
      stream.getTracks().forEach((t) => t.stop())
      setAudioSession('playback')
    },
  }
}
