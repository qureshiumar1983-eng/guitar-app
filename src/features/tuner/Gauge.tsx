/** Semicircular cents gauge: −50 (left) … +50 (right), green zone in the middle. */
export function Gauge({ cents, active, inTuneCents }: { cents: number; active: boolean; inTuneCents: number }) {
  const clamped = Math.max(-50, Math.min(50, cents))
  const angle = (clamped / 50) * 70 // degrees either side of vertical
  const zone = (inTuneCents / 50) * 70

  const arc = (from: number, to: number, r: number) => {
    const p = (deg: number) => {
      const rad = ((deg - 90) * Math.PI) / 180
      return `${100 + r * Math.cos(rad)} ${110 + r * Math.sin(rad)}`
    }
    return `M ${p(from)} A ${r} ${r} 0 0 1 ${p(to)}`
  }

  const ticks = [-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50]

  return (
    <svg className="gauge" viewBox="0 0 200 125" role="img" aria-label={active ? `${Math.round(cents)} cents` : 'Waiting for a note'}>
      <path d={arc(-70, 70, 88)} className="gauge-track" />
      <path d={arc(-zone, zone, 88)} className="gauge-zone" />
      {ticks.map((t) => {
        const a = ((t / 50) * 70 - 90) * (Math.PI / 180)
        const r1 = t === 0 ? 70 : 76
        return (
          <line
            key={t}
            x1={100 + r1 * Math.cos(a)}
            y1={110 + r1 * Math.sin(a)}
            x2={100 + 82 * Math.cos(a)}
            y2={110 + 82 * Math.sin(a)}
            className="gauge-tick"
          />
        )
      })}
      <text x="22" y="122" className="gauge-label">♭</text>
      <text x="172" y="122" className="gauge-label">♯</text>
      <g className="gauge-needle" style={{ transform: `rotate(${active ? angle : 0}deg)`, opacity: active ? 1 : 0.25 }}>
        <line x1="100" y1="110" x2="100" y2="30" />
        <circle cx="100" cy="110" r="7" />
      </g>
    </svg>
  )
}
