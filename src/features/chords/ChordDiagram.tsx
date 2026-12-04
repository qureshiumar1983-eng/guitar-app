import { diagramBaseFret, type ChordShape } from '../../music/chords'

const LEFT = 26
const TOP = 30
const STRING_GAP = 18
const FRET_GAP = 22
const FRETS = 5
const WIDTH = LEFT + STRING_GAP * 5 + 14
const HEIGHT = TOP + FRET_GAP * FRETS + 8

interface Props {
  chord: ChordShape
  /** Called with the string index (0 = low E) when a string is tapped. */
  onStringTap?: (index: number) => void
  highlightString?: number | null
  className?: string
}

/** Right-handed chord box: low E on the left, nut at the top. */
export function ChordDiagram({ chord, onStringTap, highlightString, className }: Props) {
  const base = diagramBaseFret(chord)
  const x = (i: number) => LEFT + i * STRING_GAP
  const yMid = (fret: number) => TOP + (fret - base + 0.5) * FRET_GAP
  const barre = chord.barre
  const barreFinger = barre ? chord.fingers[6 - barre.from] : undefined

  return (
    <svg
      className={`chord-diagram ${className ?? ''}`}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={`${chord.name} chord diagram: ${describe(chord)}`}
    >
      {/* nut or base fret label */}
      {base === 1 ? (
        <rect x={LEFT - 1.5} y={TOP - 5} width={STRING_GAP * 5 + 3} height={5} rx={1.5} className="cd-nut" />
      ) : (
        <text x={LEFT - 9} y={TOP + FRET_GAP * 0.5 + 4} className="cd-basefret" textAnchor="end">
          {base}
        </text>
      )}

      {/* frets */}
      {Array.from({ length: FRETS + 1 }, (_, i) => (
        <line key={`f${i}`} x1={LEFT} x2={x(5)} y1={TOP + i * FRET_GAP} y2={TOP + i * FRET_GAP} className="cd-fret" />
      ))}

      {/* strings (thicker for bass) */}
      {chord.frets.map((_, i) => (
        <line
          key={`s${i}`}
          x1={x(i)}
          x2={x(i)}
          y1={TOP}
          y2={TOP + FRETS * FRET_GAP}
          className={`cd-string${highlightString === i ? ' cd-string-active' : ''}`}
          strokeWidth={1.8 - i * 0.18}
        />
      ))}

      {/* open / muted markers */}
      {chord.frets.map((fret, i) =>
        fret === 0 ? (
          <circle key={`o${i}`} cx={x(i)} cy={TOP - 14} r={5} className="cd-open" />
        ) : fret < 0 ? (
          <g key={`x${i}`} className="cd-muted" transform={`translate(${x(i)} ${TOP - 14})`}>
            <line x1={-4.5} y1={-4.5} x2={4.5} y2={4.5} />
            <line x1={-4.5} y1={4.5} x2={4.5} y2={-4.5} />
          </g>
        ) : null,
      )}

      {/* barre */}
      {barre && (
        <g>
          <rect
            x={x(6 - barre.from) - 8}
            y={yMid(barre.fret) - 8}
            width={x(6 - barre.to) - x(6 - barre.from) + 16}
            height={16}
            rx={8}
            className="cd-dot"
          />
          {barreFinger ? (
            <text x={x(6 - barre.from)} y={yMid(barre.fret) + 4} className="cd-finger" textAnchor="middle">
              {barreFinger}
            </text>
          ) : null}
        </g>
      )}

      {/* finger dots */}
      {chord.frets.map((fret, i) => {
        if (fret <= 0) return null
        const stringNo = 6 - i
        const onBarre = barre && fret === barre.fret && stringNo <= barre.from && stringNo >= barre.to && chord.fingers[i] === barreFinger
        if (onBarre) return null
        return (
          <g key={`d${i}`}>
            <circle cx={x(i)} cy={yMid(fret)} r={8} className="cd-dot" />
            {chord.fingers[i] ? (
              <text x={x(i)} y={yMid(fret) + 4} className="cd-finger" textAnchor="middle">
                {chord.fingers[i]}
              </text>
            ) : null}
          </g>
        )
      })}

      {/* tap targets */}
      {onStringTap &&
        chord.frets.map((_, i) => (
          <rect
            key={`t${i}`}
            x={x(i) - STRING_GAP / 2}
            y={0}
            width={STRING_GAP}
            height={HEIGHT}
            fill="transparent"
            onClick={() => onStringTap(i)}
            style={{ cursor: 'pointer' }}
          />
        ))}
    </svg>
  )
}

const STRING_NAMES = ['low E', 'A', 'D', 'G', 'B', 'high E']

function describe(chord: ChordShape): string {
  return chord.frets
    .map((fret, i) => {
      const name = STRING_NAMES[i]
      if (fret < 0) return `${name} muted`
      if (fret === 0) return `${name} open`
      const finger = chord.fingers[i]
      return `${name} fret ${fret}${finger ? ` finger ${finger}` : ''}`
    })
    .join(', ')
}
