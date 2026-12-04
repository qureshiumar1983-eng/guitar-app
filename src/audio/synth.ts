import { midiToFreq } from '../music/notes'
import { getAudioContext, setAudioSession, unlockAudio } from './context'

/**
 * Plucked-string synthesis (Karplus–Strong). Buffers are rendered once per
 * note and cached, so there are no audio files to download.
 */
const cache = new Map<number, AudioBuffer>()

function renderPluck(ctx: BaseAudioContext, midi: number, seconds = 2.8): AudioBuffer {
  const sr = ctx.sampleRate
  const freq = midiToFreq(midi)
  const period = Math.round(sr / freq)
  const length = Math.floor(sr * seconds)
  const buffer = ctx.createBuffer(1, length, sr)
  const out = buffer.getChannelData(0)

  // Excitation: filtered noise burst (softer, more like a pick than a click).
  const ring = new Float32Array(period)
  let prev = 0
  for (let i = 0; i < period; i++) {
    const noise = Math.random() * 2 - 1
    prev = prev * 0.5 + noise * 0.5
    ring[i] = prev
  }

  // Higher notes decay faster, like a real string.
  const decay = 0.996 - Math.min(0.006, (freq - 82) / 120000)
  let idx = 0
  for (let n = 0; n < length; n++) {
    const next = (idx + 1) % period
    const v = ring[idx]!
    ring[idx] = decay * 0.5 * (v + ring[next]!)
    out[n] = v
    idx = next
  }

  // Normalise and fade out the tail.
  let peak = 0
  for (let n = 0; n < length; n++) peak = Math.max(peak, Math.abs(out[n]!))
  const fade = Math.floor(sr * 0.3)
  for (let n = 0; n < length; n++) {
    let g = peak > 0 ? 0.8 / peak : 1
    if (n > length - fade) g *= (length - n) / fade
    out[n]! *= g
  }
  return buffer
}

function bufferFor(midi: number): AudioBuffer {
  const ctx = getAudioContext()
  let b = cache.get(midi)
  if (!b) {
    b = renderPluck(ctx, midi)
    cache.set(midi, b)
  }
  return b
}

function playBuffer(buffer: AudioBuffer, when: number, gain: number): void {
  const ctx = getAudioContext()
  const src = ctx.createBufferSource()
  src.buffer = buffer
  const g = ctx.createGain()
  g.gain.value = gain
  src.connect(g).connect(ctx.destination)
  src.start(when)
}

/** Play one note. Call from a tap handler. */
export async function playNote(midi: number, gain = 0.7): Promise<void> {
  setAudioSession('playback')
  const ctx = await unlockAudio()
  playBuffer(bufferFor(midi), ctx.currentTime + 0.01, gain)
}

/** Strum notes low to high (down strum) or high to low (up strum). */
export async function strum(midiNotes: number[], direction: 'down' | 'up' = 'down', spreadMs = 28): Promise<void> {
  if (midiNotes.length === 0) return
  setAudioSession('playback')
  const ctx = await unlockAudio()
  const notes = direction === 'down' ? midiNotes : [...midiNotes].reverse()
  const gain = 0.9 / Math.sqrt(notes.length)
  const t0 = ctx.currentTime + 0.02
  notes.forEach((m, i) => playBuffer(bufferFor(m), t0 + (i * spreadMs) / 1000, gain))
}
