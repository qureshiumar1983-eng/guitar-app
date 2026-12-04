import { Link } from 'react-router-dom'
import type { ChordAccuracy } from '../../progress/stats'
import { displayChord, shapeFor } from '../../songs/chordSymbol'

/** Horizontal bars, weakest chord first. Values are written out, so colour is never the only cue. */
export function ChordAccuracyList({ chords }: { chords: ChordAccuracy[] }) {
  return (
    <ul className="acc-list">
      {chords.map((c) => {
        const shape = shapeFor(c.chord)
        const body = (
          <>
            <span className="acc-name">{displayChord(c.chord)}</span>
            <span className="acc-track" aria-hidden>
              <span className="acc-bar" style={{ width: `${Math.max(c.accuracy, 2)}%` }} />
            </span>
            <span className="acc-value">
              {c.accuracy}%<span className="muted small"> · {c.attempts}</span>
            </span>
          </>
        )
        const label = `${displayChord(c.chord)}: ${c.accuracy}% right over ${c.attempts} tries`
        return (
          <li key={c.chord}>
            {shape ? (
              <Link to={`/chords/${shape.id}`} className="acc-row" aria-label={label}>
                {body}
              </Link>
            ) : (
              <div className="acc-row" aria-label={label}>
                {body}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
