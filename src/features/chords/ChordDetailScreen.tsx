import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ScreenHeader } from '../../app/ScreenHeader'
import { playNote, strum } from '../../audio/synth'
import { PlayIcon } from '../../design/icons'
import { CATEGORY_LABELS, chordMidiNotes, findChord } from '../../music/chords'
import { noteName, prettyNote } from '../../music/notes'
import { STANDARD_TUNING } from '../../music/tuning'
import { ChordDiagram } from './ChordDiagram'
import './chords.css'

export function ChordDetailScreen() {
  const { id = '' } = useParams()
  const chord = findChord(id)
  const [active, setActive] = useState<number | null>(null)

  if (!chord) {
    return (
      <main className="screen">
        <ScreenHeader title="Chord" back />
        <p className="empty muted">
          Chord not found. <Link to="/chords">Back to chords</Link>
        </p>
      </main>
    )
  }

  const notes = chordMidiNotes(chord)

  const flash = (i: number, ms = 300) => {
    setActive(i)
    window.setTimeout(() => setActive((cur) => (cur === i ? null : cur)), ms)
  }

  const tapString = (i: number) => {
    const fret = chord.frets[i]!
    if (fret < 0) return
    flash(i)
    void playNote(STANDARD_TUNING[i]!.midi + fret)
  }

  const pickSlowly = () => {
    const sounding = chord.frets.map((f, i) => (f >= 0 ? i : -1)).filter((i) => i >= 0)
    sounding.forEach((i, n) => window.setTimeout(() => flash(i, 350), n * 350))
    void strum(notes, 'down', 350)
  }

  return (
    <main className="screen chord-detail">
      <ScreenHeader title="" back />
      <div className="chord-title">
        <div className="chord-title-name">{chord.name}</div>
        <p className="muted">{CATEGORY_LABELS[chord.category]}{chord.beginner ? ' · beginner friendly' : ''}</p>
      </div>

      <div className="chord-detail-diagram">
        <ChordDiagram chord={chord} onStringTap={tapString} highlightString={active} />
      </div>
      <p className="muted" style={{ textAlign: 'center', fontSize: 'var(--text-sm)' }}>
        Tap a string to hear it. Numbers show which finger to use.
      </p>

      <div className="stack">
        <button className="btn btn-primary btn-block btn-lg" onClick={() => void strum(notes)}>
          <PlayIcon /> Strum
        </button>
        <button className="btn btn-secondary btn-block" onClick={pickSlowly}>
          Pick string by string
        </button>
      </div>
      <div className="chord-notes" aria-label="Notes in this voicing">
        {notes.map((m, i) => (
          <span key={i} className="note-pill">
            {prettyNote(noteName(m))}
          </span>
        ))}
      </div>

      {chord.tip && <p className="notice">{chord.tip}</p>}

    </main>
  )
}
