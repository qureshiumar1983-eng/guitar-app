import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ScreenHeader } from '../../app/ScreenHeader'
import { ChevronIcon, SongsIcon } from '../../design/icons'
import { addSamples, seedSamplesOnce } from '../../songs/samples'
import { storage, type SongRecord } from '../../storage'
import { useRemoteChanges } from '../../sync/SyncProvider'
import './songs.css'

export function SongsScreen() {
  const [songs, setSongs] = useState<SongRecord[] | null>(null)

  const load = async () => setSongs(await storage().songs.all())
  const remote = useRemoteChanges()
  useEffect(() => {
    void seedSamplesOnce().then(load)
  }, [remote])

  return (
    <main className="screen">
      <ScreenHeader title="Songs" />
      <Link to="/songs/import" className="btn btn-primary btn-block btn-lg">
        Import a song
      </Link>

      {songs && songs.length === 0 && (
        <div className="card empty stack">
          <p>No songs yet. Import a chord chart, or add the two samples.</p>
          <button className="btn btn-secondary" onClick={() => void addSamples().then(load)}>
            Add sample songs
          </button>
        </div>
      )}

      <ul className="song-list">
        {songs?.map((s) => (
          <li key={s.id}>
            <Link to={`/songs/${s.id}`} className="card card-link">
              <span className="card-icon">
                <SongsIcon />
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span className="card-title song-title">{s.chart.title}</span>
                <span className="muted">
                  {s.chart.artist} · {cap(s.chart.difficulty)}
                  {s.videoId ? ' · ▶︎ video' : ''}
                </span>
              </span>
              <span className="muted" style={{ width: 24 }}>
                <ChevronIcon />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
