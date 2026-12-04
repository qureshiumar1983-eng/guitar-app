import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ScreenHeader } from '../../app/ScreenHeader'
import { strum } from '../../audio/synth'
import { CATEGORY_LABELS, CHORDS, chordMidiNotes, type ChordCategory } from '../../music/chords'
import { ChordDiagram } from './ChordDiagram'
import './chords.css'

type Filter = 'beginner' | 'all' | ChordCategory
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'beginner', label: 'Beginner' },
  { id: 'all', label: 'All' },
  ...(Object.keys(CATEGORY_LABELS) as ChordCategory[]).map((id) => ({ id, label: CATEGORY_LABELS[id] })),
]

export function ChordListScreen() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const filter = (params.get('f') as Filter | null) ?? 'beginner'
  const [query, setQuery] = useState('')

  const chords = useMemo(() => {
    const q = query.trim().toLowerCase().replace('#', '♯')
    return CHORDS.filter((c) => {
      if (q) return c.name.toLowerCase().startsWith(q) || c.id.startsWith(q)
      if (filter === 'all') return true
      if (filter === 'beginner') return !!c.beginner
      return c.category === filter
    })
  }, [filter, query])

  return (
    <main className="screen">
      <ScreenHeader title="Chords" />
      <input
        className="search"
        type="search"
        placeholder="Find a chord, e.g. Am"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search chords"
        autoCapitalize="characters"
        autoCorrect="off"
      />
      {!query && (
        <div className="chips" role="group" aria-label="Filter">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              className="chip"
              aria-pressed={filter === f.id}
              onClick={() => setParams({ f: f.id }, { replace: true })}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}
      {chords.length === 0 ? (
        <p className="empty muted">No chords match “{query}”.</p>
      ) : (
        <div className="chord-grid">
          {chords.map((c) => (
            <button
              key={c.id}
              className="chord-card"
              onClick={() => {
                void strum(chordMidiNotes(c))
                navigate(`/chords/${c.id}`)
              }}
            >
              <span className="chord-card-name">{c.name}</span>
              <ChordDiagram chord={c} />
            </button>
          ))}
        </div>
      )}
    </main>
  )
}
