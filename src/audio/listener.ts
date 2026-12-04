import { chromaFromSpectrum, dbToLinear, type Chroma } from './chroma'
import { getAudioContext } from './context'
import { openMic, type MicInput } from './mic'
import { OnsetDetector, rms } from './onset'
import { PitchTracker, type PitchReading } from './pitch'

export interface ListenFrame {
  /** AudioContext time in ms (same clock as audio playback). */
  time: number
  /** Short-window loudness. */
  level: number
  onset: boolean
  pitch: PitchReading | null
  chroma: Chroma
}

export type FrameHandler = (f: ListenFrame) => void

const FFT = 8192
const PITCH_WINDOW = 4096
const LEVEL_WINDOW = 1024

/**
 * Opens the mic and calls `onFrame` about 60 times a second with loudness,
 * attack detection, single-note pitch and a chord chroma.
 */
export class Listener {
  private mic: MicInput | null = null
  private raf = 0

  async start(onFrame: FrameHandler): Promise<void> {
    this.stop()
    const mic = await openMic(FFT)
    this.mic = mic
    const ctx = getAudioContext()
    const analyser = mic.analyser
    const time = new Float32Array(FFT)
    const db = new Float32Array(analyser.frequencyBinCount)
    const lin = new Float32Array(analyser.frequencyBinCount)
    const pitchBuf = new Float32Array(PITCH_WINDOW)
    const tracker = new PitchTracker(ctx.sampleRate, PITCH_WINDOW, { minFreq: 70, maxFreq: 1400, minClarity: 0.85, minRms: 0.008 })
    const onsets = new OnsetDetector()

    const tick = () => {
      analyser.getFloatTimeDomainData(time)
      analyser.getFloatFrequencyData(db)
      const now = ctx.currentTime * 1000
      const level = rms(time, FFT - LEVEL_WINDOW, FFT)
      pitchBuf.set(time.subarray(FFT - PITCH_WINDOW))
      onFrame({
        time: now,
        level,
        onset: onsets.push(level, now),
        pitch: tracker.analyse(pitchBuf),
        chroma: chromaFromSpectrum(dbToLinear(db, lin), ctx.sampleRate, FFT),
      })
      this.raf = requestAnimationFrame(tick)
    }
    this.raf = requestAnimationFrame(tick)
  }

  stop(): void {
    cancelAnimationFrame(this.raf)
    this.mic?.stop()
    this.mic = null
  }
}
