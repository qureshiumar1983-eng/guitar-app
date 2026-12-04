import { Link, useNavigate, useParams } from 'react-router-dom'
import { ScreenHeader } from '../../app/ScreenHeader'
import { PlayIcon } from '../../design/icons'
import { capoFor } from '../../songs/chart'
import { displayChord } from '../../songs/chordSymbol'
import { thumbnailUrl } from '../../songs/youtube'
import { storage } from '../../storage'
import { cap } from './SongsScreen'
import { useSong } from './useSong'
import './songs.css'

export function SongScreen() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { song, sync, save } = useSong(id)

  if (song === undefined) return <main className="screen" />
  if (song === null)
    return (
      <main className="screen">
        <ScreenHeader title="Song" back />
        <p className="empty muted">
          Song not found. <Link to="/songs">All songs</Link>
        </p>
      </main>
    )

  const c = song.chart
  const simplified = !!song.simplified && !!c.simplified
  const capo = capoFor(c, simplified)
  const uniqueChords = [...new Set(c.sections.flatMap((s) => s.bars.flat()))].filter((x) => x !== 'N.C.')
  const shownChords = uniqueChords.map((ch) => (simplified ? (c.simplified!.chordMap[ch] ?? ch) : ch))

  const exportJson = async () => {
    const json = JSON.stringify(c, null, 2)
    const file = new File([json], `${c.id}.json`, { type: 'application/json' })
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: c.title }).catch(() => {})
    else {
      await navigator.clipboard.writeText(json)
      alert('Chart JSON copied to the clipboard.')
    }
  }

  const remove = async () => {
    if (!confirm(`Delete “${c.title}”?`)) return
    await storage().songs.remove(song.id)
    navigate('/songs', { replace: true })
  }

  return (
    <main className="screen">
      <ScreenHeader title="" back />
      <header className="song-head">
        <h1>{c.title}</h1>
        <p className="muted">{c.artist}</p>
        <div className="tags">
          <span className="tag">{cap(c.difficulty)}</span>
          <span className="tag">Key {displayChord(c.key)}</span>
          <span className="tag">{c.tempo} BPM</span>
          <span className="tag">
            {c.timeSignature.beats}/{c.timeSignature.unit}
          </span>
          {capo > 0 && <span className="tag tag-strong">Capo {capo}</span>}
        </div>
      </header>

      {c.simplified && (
        <div className="segmented" role="group" aria-label="Chord version">
          <button aria-pressed={!simplified} onClick={() => void save({ ...song, simplified: false })}>
            Original
          </button>
          <button aria-pressed={simplified} onClick={() => void save({ ...song, simplified: true })}>
            Beginner
          </button>
        </div>
      )}
      {simplified && c.simplified?.note && <p className="muted">{c.simplified.note}</p>}

      <section className="stack">
        <h2>Chords</h2>
        <div className="chord-chips">
          {[...new Set(shownChords)].map((ch) => (
            <span key={ch} className="tag tag-chord">
              {displayChord(ch)}
            </span>
          ))}
        </div>
        {c.strumming && (
          <p className="muted">
            Strum: <span className="strum-text">{c.strumming.pattern.replace(/D/g, '↓').replace(/U/g, '↑').replace(/\./g, '·')}</span>
          </p>
        )}
      </section>

      <section className="stack">
        <h2>Video</h2>
        {song.videoId ? (
          <Link to={`/songs/${song.id}/video`} className="card video-card">
            <img src={thumbnailUrl(song.videoId)} alt="" width={120} height={68} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span className="video-title">{song.videoTitle ?? 'YouTube video'}</span>
              <span className={sync ? 'synced' : 'muted'}>{sync ? `✓ Synced · ${sync.bpm.toFixed(1)} BPM` : 'Not synced yet'}</span>
            </span>
          </Link>
        ) : (
          <p className="muted">No video yet. Find one to play along with, or practise with a click track.</p>
        )}
      </section>

      <div className="sticky-action stack">
        {!song.videoId ? (
          <Link to={`/songs/${song.id}/video`} className="btn btn-primary btn-block btn-lg">
            Find the song on YouTube
          </Link>
        ) : !sync ? (
          <Link to={`/songs/${song.id}/sync`} className="btn btn-primary btn-block btn-lg">
            Sync with the video
          </Link>
        ) : (
          <Link to={`/songs/${song.id}/play`} className="btn btn-primary btn-block btn-lg">
            <PlayIcon /> Play along
          </Link>
        )}
      </div>

      <section className="row" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
        <Link to={`/songs/${song.id}/edit`} className="btn btn-ghost">
          Edit chords
        </Link>
        {song.videoId && sync && (
          <Link to={`/songs/${song.id}/sync`} className="btn btn-ghost">
            Re-sync
          </Link>
        )}
        <Link to={`/songs/${song.id}/play?practice=1`} className="btn btn-ghost">
          Click track
        </Link>
        <button className="btn btn-ghost" onClick={() => void exportJson()}>
          Export
        </button>
        <button className="btn btn-ghost danger" onClick={() => void remove()}>
          Delete
        </button>
      </section>
    </main>
  )
}
