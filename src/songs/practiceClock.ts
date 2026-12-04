import { getAudioContext, setAudioSession, unlockAudio } from '../audio/context'
import type { PlayerStatus, VideoController } from './ytPlayer'

/**
 * Same interface as the video, driven by the audio clock, with a metronome.
 * Used to practise a song when no video is chosen.
 */
export function createPracticeClock(bpm: number, beatsPerBar: number, onStatus: (s: PlayerStatus) => void): VideoController {
  let status: PlayerStatus = 'ready'
  let rate = 1
  let mediaAt = 0 // media time when last started/paused/seeked
  let ctxAt = 0 // context time at that moment
  let timer = 0
  let nextBeat = 0

  const ctxNow = () => getAudioContext().currentTime
  const time = () => (status === 'playing' ? mediaAt + (ctxNow() - ctxAt) * rate : mediaAt)
  const beatSec = 60 / bpm

  const click = (at: number, accent: boolean) => {
    const ctx = getAudioContext()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.value = accent ? 1500 : 1000
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(0.35, at + 0.002)
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05)
    o.connect(g).connect(ctx.destination)
    o.start(at)
    o.stop(at + 0.06)
  }

  // Schedule clicks a little ahead so timing is sample-accurate.
  const schedule = () => {
    const horizon = time() + 0.2 * rate
    while (nextBeat * beatSec < horizon) {
      const media = nextBeat * beatSec
      const at = ctxAt + (media - mediaAt) / rate
      if (at >= ctxNow() - 0.01) click(at, nextBeat % beatsPerBar === 0)
      nextBeat++
    }
  }

  const set = (s: PlayerStatus) => {
    status = s
    onStatus(s)
  }

  return {
    play: () => {
      setAudioSession('playback')
      void unlockAudio().then(() => {
        ctxAt = ctxNow()
        nextBeat = Math.ceil(mediaAt / beatSec - 1e-6)
        set('playing')
        window.clearInterval(timer)
        timer = window.setInterval(schedule, 50)
        schedule()
      })
    },
    pause: () => {
      mediaAt = time()
      window.clearInterval(timer)
      set('paused')
    },
    seek: (sec) => {
      const playing = status === 'playing'
      mediaAt = Math.max(0, sec)
      ctxAt = ctxNow()
      nextBeat = Math.ceil(mediaAt / beatSec - 1e-6)
      if (playing) schedule()
    },
    setRate: (r) => {
      mediaAt = time()
      ctxAt = ctxNow()
      rate = r
    },
    rates: () => [0.5, 0.75, 1],
    time,
    status: () => status,
    destroy: () => window.clearInterval(timer),
  }
}
