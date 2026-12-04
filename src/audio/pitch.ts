import { PitchDetector } from 'pitchy'

export interface PitchReading {
  freq: number
  clarity: number
  rms: number
}

/** Tracks the pitch of a single note using the McLeod pitch method. */
export class PitchTracker {
  private detector: PitchDetector<Float32Array>
  private buffer: Float32Array<ArrayBuffer>

  constructor(
    private readonly sampleRate: number,
    bufferSize: number,
    private readonly opts = { minFreq: 60, maxFreq: 1400, minClarity: 0.9, minRms: 0.01 },
  ) {
    this.detector = PitchDetector.forFloat32Array(bufferSize)
    this.detector.minVolumeDecibels = -45
    this.buffer = new Float32Array(bufferSize)
  }

  /** Analyse the analyser's current window; null when there is no clear note. */
  readAnalyser(analyser: AnalyserNode): PitchReading | null {
    analyser.getFloatTimeDomainData(this.buffer)
    return this.analyse(this.buffer)
  }

  analyse(samples: Float32Array<ArrayBuffer>): PitchReading | null {
    let sum = 0
    for (let i = 0; i < samples.length; i++) sum += samples[i]! * samples[i]!
    const rms = Math.sqrt(sum / samples.length)
    if (rms < this.opts.minRms) return null

    const [freq, clarity] = this.detector.findPitch(samples, this.sampleRate)
    if (clarity < this.opts.minClarity || freq < this.opts.minFreq || freq > this.opts.maxFreq) return null
    return { freq, clarity, rms }
  }
}

/** Median of the last N readings: removes one-off octave jumps and jitter. */
export class MedianSmoother {
  private values: number[] = []
  constructor(private readonly size = 5) {}

  push(v: number): number {
    this.values.push(v)
    if (this.values.length > this.size) this.values.shift()
    const sorted = [...this.values].sort((a, b) => a - b)
    return sorted[Math.floor(sorted.length / 2)]!
  }

  reset(): void {
    this.values = []
  }
}
