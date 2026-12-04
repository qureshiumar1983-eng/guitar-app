import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ScreenHeader } from '../../app/ScreenHeader'
import { strum } from '../../audio/synth'
import { CHORDS, chordMidiNotes } from '../../music/chords'
import { validateChart, type Chart } from '../../songs/chart'
import { displayChord, isValidChordSymbol, shapeFor } from '../../songs/chordSymbol'
import { buildTimeline } from '../../songs/timeline'
import type { SongRecord } from '../../storage'
import { ChartView } from './ChartView'
import { useSong } from './useSong'
import './songs.css'

export function EditScreen() {
  const { id = '' } = useParams()
  const { song, save } = useSong(id)
  if (!song) return <main className="screen" />
  return <Editor song={song} save={save} />
}

/** Library chord names in a form charts use (B♭ → Bb). */
const LIBRARY = [...new Set(CHORDS.map((c) => c.name.replace(' (easy)', '').replace('♯', '#').replace('♭', 'b')))]

function Editor({ song, save }: { song: SongRecord; save: (s: SongRecord) => Promise<void> }) {
  const navigate = useNavigate()
  const [chart, setChart] = useState<Chart>(() => structuredClone(song.chart))
  const [selected, setSelected] = useState<number | null>(null)
  const [wholeRun, setWholeRun] = useState(true)
  const [custom, setCustom] = useState('')
  const [dirty, setDirty] = useState(false)

  // Edit each section once, ignoring repeats.
  const flat = useMemo(() => ({ ...chart, sections: chart.sections.map((s) => ({ ...s, repeat: 1 })) }), [chart])
  const timeline = useMemo(() => buildTimeline(flat), [flat])
  const used = useMemo(() => [...new Set(chart.sections.flatMap((s) => s.bars.flat()))], [chart])

  const target = selected !== null ? timeline.beats[selected] : undefined
  const run = useMemo(() => {
    if (!target) return new Set<number>()
    const raw = (i: number) => chart.sections[timeline.beats[i]!.section]!.bars[timeline.beats[i]!.barInSection]![timeline.beats[i]!.beatInBar]
    const set = new Set([target.index])
    if (wholeRun) {
      const same = raw(target.index)
      for (let i = target.index + 1; i < timeline.beats.length && timeline.beats[i]!.section === target.section && raw(i) === same; i++) set.add(i)
      for (let i = target.index - 1; i >= 0 && timeline.beats[i]!.section === target.section && raw(i) === same; i--) set.add(i)
    }
    return set
  }, [target, wholeRun, chart, timeline])

  const apply = (symbol: string) => {
    if (!isValidChordSymbol(symbol)) return
    const next = structuredClone(chart)
    for (const i of run) {
      const b = timeline.beats[i]!
      next.sections[b.section]!.bars[b.barInSection]![b.beatInBar] = symbol
    }
    setChart(next)
    setDirty(true)
    setSelected(null)
    setCustom('')
  }

  const saveAll = async () => {
    // Drop simplified mappings for chords that no longer appear.
    const next = structuredClone(chart)
    if (next.simplified) {
      const nowUsed = new Set(next.sections.flatMap((s) => s.bars.flat()))
      next.simplified.chordMap = Object.fromEntries(Object.entries(next.simplified.chordMap).filter(([k]) => nowUsed.has(k)))
    }
    const r = validateChart(next)
    if (!r.ok) return alert(r.errors.join('\n'))
    await save({ ...song, chart: r.chart })
    navigate(-1)
  }

  return (
    <main className="screen">
      <ScreenHeader title="Edit chords" back />
      <p className="muted">Tap a beat to change its chord. {chart.simplified ? 'You are editing the original chords.' : ''}</p>
      <ChartView timeline={timeline} current={-1} onBeatTap={setSelected} selected={run} autoScroll={false} />

      <div className="sticky-action">
        <button className="btn btn-primary btn-block btn-lg" disabled={!dirty} onClick={() => void saveAll()}>
          Save changes
        </button>
      </div>

      {target && (
        <div className="sheet-backdrop" onClick={() => setSelected(null)}>
          <div className="sheet" role="dialog" aria-label="Choose a chord" onClick={(e) => e.stopPropagation()}>
            <h2>
              Bar {target.barInSection + 1}, beat {target.beatInBar + 1}: {displayChord(target.chord)}
            </h2>
            <label className="toggle-row">
              <input type="checkbox" checked={wholeRun} onChange={(e) => setWholeRun(e.target.checked)} />
              <span>Change all {run.size > 1 ? `${run.size} beats` : 'beats'} of this chord in a row</span>
            </label>
            <p className="muted small">In this song</p>
            <div className="chord-chips">
              {used.map((c) => (
                <button key={c} className="tag tag-chord" onClick={() => apply(c)}>
                  {displayChord(c)}
                </button>
              ))}
            </div>
            <p className="muted small">All chords</p>
            <div className="chord-chips picker-grid">
              {LIBRARY.map((c) => (
                <button
                  key={c}
                  className="tag tag-chord"
                  onClick={() => {
                    const shape = shapeFor(c)
                    if (shape) void strum(chordMidiNotes(shape))
                    apply(c)
                  }}
                >
                  {displayChord(c)}
                </button>
              ))}
            </div>
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault()
                apply(custom.trim())
              }}
            >
              <input
                className="search"
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                placeholder="Other, e.g. Ebmaj7 or N.C."
                autoCapitalize="off"
                autoCorrect="off"
                aria-label="Other chord"
              />
              <button className="btn btn-secondary" disabled={!isValidChordSymbol(custom.trim())}>
                Set
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}
