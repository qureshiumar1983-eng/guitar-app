import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ScreenHeader } from '../../app/ScreenHeader'
import { parseChartJson } from '../../songs/chart'
import { storage } from '../../storage'
import './songs.css'

const EXAMPLE = `{
  "schemaVersion": 1,
  "title": "My Song",
  "artist": "Someone",
  "key": "G",
  "tempo": 90,
  "timeSignature": { "beats": 4, "unit": 4 },
  "capo": 0,
  "difficulty": "beginner",
  "strumming": { "subdivision": 8, "pattern": "D.DU.UDU" },
  "sections": [
    { "type": "verse", "bars": [
      ["G","G","G","G"], ["C","C","D","D"]
    ] }
  ]
}`

export function ImportScreen() {
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  const importText = async (json: string) => {
    setBusy(true)
    const r = parseChartJson(json)
    if (!r.ok) {
      setErrors(r.errors)
      setBusy(false)
      return
    }
    const existing = await storage().songs.get(r.chart.id)
    if (existing && !confirm(`“${r.chart.title}” is already in your songs. Replace its chords? Your video and sync are kept.`)) {
      setBusy(false)
      return
    }
    const now = Date.now()
    await storage().songs.put({ ...(existing ?? { createdAt: now }), id: r.chart.id, chart: r.chart, updatedAt: now })
    navigate(`/songs/${r.chart.id}`, { replace: true })
  }

  const onFile = async (file: File | undefined) => {
    if (!file) return
    const content = await file.text()
    setText(content)
    void importText(content)
  }

  return (
    <main className="screen">
      <ScreenHeader title="Import a song" back />
      <p className="muted">Paste a chord chart in JSON, or choose a .json file. Charts have chords only, no lyrics.</p>

      <label className="btn btn-secondary btn-block file-btn">
        Choose a file
        <input type="file" accept=".json,application/json" onChange={(e) => void onFile(e.target.files?.[0])} />
      </label>

      <textarea
        className="json-input"
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setErrors([])
        }}
        placeholder="Paste JSON here"
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        aria-label="Chart JSON"
      />

      {errors.length > 0 && (
        <div className="notice error-list" role="alert">
          <strong>Please fix {errors.length === 1 ? 'this' : `these ${errors.length} things`}:</strong>
          <ul>
            {errors.slice(0, 12).map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
          {errors.length > 12 && <p>…and {errors.length - 12} more.</p>}
        </div>
      )}

      <details className="help">
        <summary>What does a chart look like?</summary>
        <pre>{EXAMPLE}</pre>
        <p className="muted">
          Each bar lists one chord per beat. Use "N.C." for no chord. Sections: intro, verse, prechorus, chorus, bridge, solo,
          interlude, outro. Add <code>"repeat": 2</code> to play a section twice. An optional <code>"simplified"</code> block maps
          hard chords to easier ones.
        </p>
        <button className="btn btn-secondary" onClick={() => setText(EXAMPLE)}>
          Use this example
        </button>
      </details>

      <div className="sticky-action">
        <button className="btn btn-primary btn-block btn-lg" disabled={!text.trim() || busy} onClick={() => void importText(text)}>
          Import
        </button>
      </div>
    </main>
  )
}
