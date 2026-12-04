/**
 * Detects note/strum attacks from short-window loudness.
 * An onset is a sudden rise well above the recent average.
 */
export class OnsetDetector {
  private avg = 0
  private lastOnset = -Infinity
  private prev = 0

  constructor(
    private readonly opts = { ratio: 1.8, minRms: 0.015, refractoryMs: 110, attack: 0.15 },
  ) {}

  /** Feed one frame. Returns true when this frame starts an attack. */
  push(rms: number, timeMs: number): boolean {
    const rising = rms > this.prev
    const isOnset =
      rising &&
      rms > this.opts.minRms &&
      rms > this.avg * this.opts.ratio &&
      timeMs - this.lastOnset > this.opts.refractoryMs
    if (isOnset) this.lastOnset = timeMs
    // Slowly track the background level; follow decays quickly so the next strum stands out.
    const k = rms > this.avg ? this.opts.attack : 0.35
    this.avg += (rms - this.avg) * k
    this.prev = rms
    return isOnset
  }

  reset(): void {
    this.avg = 0
    this.prev = 0
    this.lastOnset = -Infinity
  }
}

export function rms(samples: ArrayLike<number>, from = 0, to = samples.length): number {
  let sum = 0
  for (let i = from; i < to; i++) sum += samples[i]! * samples[i]!
  return Math.sqrt(sum / Math.max(1, to - from))
}
