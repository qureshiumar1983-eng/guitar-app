/** In-place radix-2 FFT. Returns magnitudes for bins 0..n/2. Used for offline analysis and tests. */
export function magnitudeSpectrum(samples: ArrayLike<number>): Float32Array {
  const n = samples.length
  if ((n & (n - 1)) !== 0) throw new Error('FFT size must be a power of two')
  const re = new Float64Array(n)
  const im = new Float64Array(n)
  // Hann window, as the browser's AnalyserNode uses a Blackman window.
  for (let i = 0; i < n; i++) re[i] = samples[i]! * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)))

  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      ;[re[i], re[j]] = [re[j]!, re[i]!]
      ;[im[i], im[j]] = [im[j]!, im[i]!]
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len
    for (let i = 0; i < n; i += len) {
      for (let k = 0; k < len / 2; k++) {
        const wr = Math.cos(ang * k)
        const wi = Math.sin(ang * k)
        const a = i + k
        const b = a + len / 2
        const tr = re[b]! * wr - im[b]! * wi
        const ti = re[b]! * wi + im[b]! * wr
        re[b] = re[a]! - tr
        im[b] = im[a]! - ti
        re[a] = re[a]! + tr
        im[a] = im[a]! + ti
      }
    }
  }
  const out = new Float32Array(n / 2)
  for (let k = 0; k < n / 2; k++) out[k] = Math.hypot(re[k]!, im[k]!) / n
  return out
}
