import { midiAt, type Position } from '../../music/fretboard'
import { noteName, prettyNote } from '../../music/notes'

interface Props {
  positions: Position[]
  /** Pitch classes drawn as roots. */
  roots?: number[]
  /** Index into positions to emphasise (current target). */
  active?: number
  /** Indices already played. */
  done?: number
  showNames?: boolean
}

const STRING_GAP = 22
const FRET_W = 46
const LEFT = 30
const TOP = 16

/** Horizontal neck, high E on top (as in tab), right-handed. */
export function Fretboard({ positions, roots = [], active, done = 0, showNames = true }: Props) {
  const fretted = positions.map((p) => p.fret)
  const maxFret = Math.max(...fretted, 1)
  const minFret = Math.min(...fretted.filter((f) => f > 0), maxFret)
  const first = maxFret <= 5 ? 1 : minFret
  const count = Math.max(4, maxFret - first + 1)
  const width = LEFT + FRET_W * count + 10
  const height = TOP + STRING_GAP * 5 + 26
  const y = (string: number) => TOP + (string - 1) * STRING_GAP
  const xCentre = (fret: number) => (fret === 0 ? LEFT - 14 : LEFT + (fret - first + 0.5) * FRET_W)

  // Draw each position once even if a sequence repeats it.
  const seen = new Map<string, number>()
  positions.forEach((p, i) => {
    const k = `${p.string}:${p.fret}`
    if (!seen.has(k) || i === active) seen.set(k, i)
  })

  return (
    <svg className="fretboard" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={describe(positions)}>
      {first === 1 ? (
        <rect x={LEFT - 3} y={TOP - 1} width={4} height={STRING_GAP * 5 + 2} className="fb-nut" />
      ) : null}
      {Array.from({ length: count + 1 }, (_, i) => (
        <line key={i} x1={LEFT + i * FRET_W} x2={LEFT + i * FRET_W} y1={TOP} y2={TOP + STRING_GAP * 5} className="fb-fret" />
      ))}
      {Array.from({ length: count }, (_, i) => {
        const fret = first + i
        return [3, 5, 7, 9, 12, 15].includes(fret) ? (
          <text key={`n${fret}`} x={LEFT + (i + 0.5) * FRET_W} y={height - 4} className="fb-fretnum" textAnchor="middle">
            {fret}
          </text>
        ) : null
      })}
      {[1, 2, 3, 4, 5, 6].map((s) => (
        <line key={s} x1={LEFT} x2={LEFT + count * FRET_W} y1={y(s)} y2={y(s)} className="fb-string" strokeWidth={0.8 + s * 0.25} />
      ))}
      {[...seen.entries()].map(([k, i]) => {
        const p = positions[i]!
        const midi = midiAt({ ...p, bend: 0 })
        const isRoot = roots.includes(midi % 12)
        const state = i === active ? 'active' : i < done ? 'done' : isRoot ? 'root' : 'plain'
        return (
          <g key={k} className={`fb-dot fb-${state}`}>
            <circle cx={xCentre(p.fret)} cy={y(p.string)} r={9.5} />
            {showNames && (
              <text x={xCentre(p.fret)} y={y(p.string) + 3.8} textAnchor="middle">
                {prettyNote(noteName(midi))}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

function describe(positions: Position[]): string {
  return positions.map((p) => `string ${p.string} ${p.fret === 0 ? 'open' : `fret ${p.fret}`}`).join(', ')
}
