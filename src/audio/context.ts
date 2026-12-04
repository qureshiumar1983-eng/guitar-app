/**
 * One shared AudioContext for the whole app.
 * Mobile browsers only allow audio to start from a user gesture, so call
 * `unlockAudio()` inside a tap handler before playing or listening.
 */
let ctx: AudioContext | null = null

type AudioSessionType = 'auto' | 'playback' | 'play-and-record' | 'ambient' | 'transient' | 'transient-solo'
interface NavigatorWithAudioSession extends Navigator {
  audioSession?: { type: AudioSessionType }
}

/**
 * iOS 17+ Safari: 'playback' makes sounds play even with the ring/silent
 * switch on; 'play-and-record' is required while the mic is open.
 */
export function setAudioSession(type: AudioSessionType): void {
  const nav = navigator as NavigatorWithAudioSession
  if (nav.audioSession) {
    try {
      nav.audioSession.type = type
    } catch {
      /* not supported */
    }
  }
}

export function getAudioContext(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: 'interactive' })
  }
  return ctx
}

export async function unlockAudio(): Promise<AudioContext> {
  const c = getAudioContext()
  if (c.state !== 'running') {
    await c.resume()
  }
  return c
}
