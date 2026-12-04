/**
 * Thin wrapper around the official YouTube IFrame Player API.
 * The app only ever plays videos through this embed; nothing is downloaded.
 */

/* Minimal typings for the parts of the API we use. */
interface YTPlayer {
  playVideo(): void
  pauseVideo(): void
  seekTo(seconds: number, allowSeekAhead: boolean): void
  getCurrentTime(): number
  getDuration(): number
  getPlayerState(): number
  setPlaybackRate(rate: number): void
  getAvailablePlaybackRates(): number[]
  destroy(): void
}

interface YTNamespace {
  Player: new (
    el: HTMLElement,
    opts: {
      videoId: string
      width?: string
      height?: string
      playerVars?: Record<string, number | string>
      events?: {
        onReady?: () => void
        onStateChange?: (e: { data: number }) => void
        onError?: (e: { data: number }) => void
      }
    },
  ) => YTPlayer
  PlayerState: { PLAYING: number; PAUSED: number; ENDED: number; BUFFERING: number; CUED: number }
}

declare global {
  interface Window {
    YT?: YTNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}

let apiPromise: Promise<YTNamespace> | null = null

export function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  apiPromise ??= new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      prev?.()
      resolve(window.YT!)
    }
    const s = document.createElement('script')
    s.src = 'https://www.youtube.com/iframe_api'
    s.async = true
    s.onerror = () => {
      apiPromise = null
      reject(new Error('Could not load the YouTube player. Check your connection.'))
    }
    document.head.appendChild(s)
  })
  return apiPromise
}

export type PlayerStatus = 'loading' | 'ready' | 'playing' | 'paused' | 'ended' | 'buffering' | 'error'

/** 101 and 150: the owner does not allow embedding. */
export function describeYouTubeError(code: number): { message: string; blocked: boolean } {
  if (code === 101 || code === 150 || code === 153)
    return { message: 'This video can’t be played inside other apps. Please pick another version.', blocked: true }
  if (code === 100) return { message: 'This video was removed or made private.', blocked: true }
  if (code === 2) return { message: 'That video id doesn’t look right.', blocked: true }
  return { message: 'The video player hit a problem. Try again.', blocked: false }
}

export interface VideoController {
  play(): void
  pause(): void
  seek(sec: number): void
  setRate(rate: number): void
  rates(): number[]
  /** Smoothed media time in seconds. */
  time(): number
  status(): PlayerStatus
  destroy(): void
}

export async function createVideoPlayer(
  el: HTMLElement,
  videoId: string,
  onStatus: (s: PlayerStatus, error?: { message: string; blocked: boolean }) => void,
): Promise<VideoController> {
  const YT = await loadYouTubeApi()
  let status: PlayerStatus = 'loading'
  let rate = 1
  // getCurrentTime can update in steps; interpolate between them.
  let lastRaw = 0
  let lastRawAt = performance.now()

  const set = (s: PlayerStatus, err?: { message: string; blocked: boolean }) => {
    status = s
    onStatus(s, err)
  }

  const player: YTPlayer = await new Promise((resolve) => {
    const p = new YT.Player(el, {
      videoId,
      width: '100%',
      height: '100%',
      playerVars: { playsinline: 1, rel: 0, modestbranding: 1, controls: 1, enablejsapi: 1, origin: location.origin },
      events: {
        onReady: () => {
          set('ready')
          resolve(p)
        },
        onStateChange: (e) => {
          const S = YT.PlayerState
          if (e.data === S.PLAYING) set('playing')
          else if (e.data === S.PAUSED) set('paused')
          else if (e.data === S.ENDED) set('ended')
          else if (e.data === S.BUFFERING) set('buffering')
        },
        onError: (e) => set('error', describeYouTubeError(e.data)),
      },
    })
  })

  return {
    play: () => player.playVideo(),
    pause: () => player.pauseVideo(),
    seek: (sec) => {
      player.seekTo(Math.max(0, sec), true)
      lastRaw = sec
      lastRawAt = performance.now()
    },
    setRate: (r) => {
      rate = r
      player.setPlaybackRate(r)
    },
    rates: () => player.getAvailablePlaybackRates?.() ?? [1],
    time: () => {
      const raw = player.getCurrentTime?.() ?? 0
      const now = performance.now()
      if (raw !== lastRaw) {
        lastRaw = raw
        lastRawAt = now
        return raw
      }
      if (status !== 'playing') return raw
      return raw + Math.min(0.5, ((now - lastRawAt) / 1000) * rate)
    },
    status: () => status,
    destroy: () => player.destroy(),
  }
}
