import { useState } from 'react'
import type { DayMinutes } from '../../progress/stats'

const W = 336
const H = 132
const BASE = 104 // baseline y
const TOP = 22 // room for the value label
const BAR = 22 // ≤ 24 px thin bars
const R = 4 // rounded data end

/** Bar with a rounded top and a square foot on the baseline. */
function barPath(x: number, h: number): string {
  if (h <= 0) return ''
  const r = Math.min(R, h)
  const y = BASE - h
  return `M${x},${BASE}V${y + r}Q${x},${y} ${x + r},${y}H${x + BAR - r}Q${x + BAR},${y} ${x + BAR},${y + r}V${BASE}Z`
}

/** Minutes practised on each of the last seven days. Single series: no legend, the title names it. */
export function WeekChart({ days }: { days: DayMinutes[] }) {
  const max = Math.max(...days.map((d) => d.minutes), 1)
  const todayIdx = days.length - 1
  const [sel, setSel] = useState<number | null>(null)
  const col = W / days.length
  // Label only the selected bar, or today's when nothing is selected.
  const labelIdx = sel ?? todayIdx

  return (
    <figure className="week-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Minutes practised, last 7 days" onMouseLeave={() => setSel(null)}>
        <line x1={0} x2={W} y1={BASE + 0.5} y2={BASE + 0.5} className="axis" />
        {days.map((d, i) => {
          const x = i * col + (col - BAR) / 2
          const h = (d.minutes / max) * (BASE - TOP)
          const active = i === labelIdx
          return (
            <g key={d.date}>
              <path d={barPath(x, h)} className="bar" opacity={sel !== null && !active ? 0.45 : 1} />
              {d.minutes === 0 && <rect x={x} y={BASE - 2} width={BAR} height={2} rx={1} className="bar-empty" />}
              {active && (
                <text x={x + BAR / 2} y={BASE - h - 8} textAnchor="middle" className="value">
                  {d.minutes} min
                </text>
              )}
              <text x={x + BAR / 2} y={H - 8} textAnchor="middle" className={`day${i === todayIdx ? ' today' : ''}`}>
                {i === todayIdx ? 'Today' : d.label}
              </text>
              {/* Hit target bigger than the mark: the whole column. */}
              <rect
                x={i * col}
                y={0}
                width={col}
                height={H}
                fill="transparent"
                onMouseEnter={() => setSel(i)}
                onClick={() => setSel(sel === i ? null : i)}
              >
                <title>{`${d.label}: ${d.minutes} min`}</title>
              </rect>
            </g>
          )
        })}
      </svg>
      <table className="sr-only">
        <caption>Minutes practised per day</caption>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}>
              <th scope="row">{d.label}</th>
              <td>{d.minutes} minutes</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
