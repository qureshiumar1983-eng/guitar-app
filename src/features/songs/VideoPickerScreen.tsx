import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ScreenHeader } from '../../app/ScreenHeader'
import { parseVideoId, searchVideos, youtubeApiKey, type VideoResult } from '../../songs/youtube'
import { useSync } from '../../sync/SyncProvider'
import { useSong } from './useSong'
import './songs.css'

export function VideoPickerScreen() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { song, save } = useSong(id)
  const [query, setQuery] = useState<string | null>(null)
  const [results, setResults] = useState<VideoResult[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [link, setLink] = useState('')
  const sync = useSync()
  // Search with the key in .env, or through the sync server when signed in.
  const hasKey = !!youtubeApiKey() || (!!sync.session && !!sync.server?.youtubeSearch)

  if (!song) return <main className="screen" />
  const q = query ?? song.chart.youtube?.searchQuery ?? `${song.chart.artist} ${song.chart.title}`

  const search = async () => {
    setBusy(true)
    setError(null)
    try {
      setResults(await searchVideos(q))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const choose = async (videoId: string, title?: string) => {
    await save({ ...song, videoId, videoTitle: title })
    navigate(`/songs/${song.id}/sync`, { replace: true })
  }

  const useLink = () => {
    const vid = parseVideoId(link)
    if (!vid) return setError('That doesn’t look like a YouTube link. Try copying it again from the Share button.')
    void choose(vid)
  }

  return (
    <main className="screen">
      <ScreenHeader title="Choose a video" back />

      {hasKey ? (
        <section className="stack">
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault()
              void search()
            }}
          >
            <input className="search" type="search" value={q} onChange={(e) => setQuery(e.target.value)} aria-label="Search YouTube" />
            <button className="btn btn-primary" disabled={busy}>
              {busy ? '…' : 'Search'}
            </button>
          </form>
          <p className="muted small">Only videos that allow playing inside other apps are shown.</p>
        </section>
      ) : (
        <p className="notice">
          Search needs a YouTube API key: in <code>.env</code>, or on the sync server when you’re signed in (see the
          README). Meanwhile you can paste a link below.
        </p>
      )}

      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}

      {results && (
        <ul className="video-results">
          {results.length === 0 && <li className="muted">No embeddable videos found. Try different words.</li>}
          {results.map((r) => (
            <li key={r.videoId}>
              <button className={`card video-card${song.videoId === r.videoId ? ' chosen' : ''}`} onClick={() => void choose(r.videoId, r.title)}>
                <img src={r.thumbnail} alt="" width={120} height={68} loading="lazy" />
                <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                  <span className="video-title">{r.title}</span>
                  <span className="muted small">{r.channel}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <section className="stack">
        <h2>Or paste a link</h2>
        <div className="row">
          <input
            className="search"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://youtu.be/…"
            inputMode="url"
            autoCapitalize="off"
            autoCorrect="off"
            aria-label="YouTube link"
          />
          <button className="btn btn-secondary" onClick={useLink} disabled={!link.trim()}>
            Use
          </button>
        </div>
        <p className="muted small">In the YouTube app tap Share › Copy link.</p>
      </section>
    </main>
  )
}
