import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ScreenHeader } from '../../app/ScreenHeader'
import { fitTaps, type SyncFit } from '../../songs/sync'
import { buildTimeline } from '../../songs/timeline'
import { displayChord } from '../../songs/chordSymbol'
import { storage } from '../../storage'
import { useSong } from './useSong'
import { useVideo } from './useVideo'
import './songs.css'

export function SyncScreen() {
  const { id = '' } = useParams()
  const { song, save } = useSong(id)
  if (!song) return <main className="screen" />
  if (!song.videoId)
    return (
      <main className="screen">
        <ScreenHeader title="Sync" back />
        <Link className="btn btn-primary" to={`/songs/${id}/video`}>
          Choose a video first
        </Link>
      </main>
    )
  return <SyncInner song={song} onClearVideo={() => void save({ ...song, videoId: undefined, videoTitle: undefined })} />
}

function SyncInner({ song, onClearVideo }: { song: NonNullable<ReturnType<typeof useSong>['song']>; onClearVideo: () => void }) {
  const navigate = useNavigate()
  const practice = useMemo(() => ({ bpm: song.chart.tempo, beatsPerBar: song.chart.timeSignature.beats }), [song.chart])
  const { host, controller, status, error } = useVideo(song.videoId!, practice)
  const [taps, setTaps] = useState<number[]>([])
  const [flash, setFlash] = useState(false)
  const fit: SyncFit | null = useMemo(() => fitTaps(taps, song.chart.tempo), [taps, song.chart.tempo])
  const timeline = useMemo(() => buildTimeline(song.chart, !!song.simplified), [song])
  const firstChord = timeline.beats[0]?.chord ?? ''
  const flashTimer = useRef(0)

  const tap = () => {
    if (!controller || controller.status() !== 'playing') {
      controller?.setRate(1)
      controller?.play()
      return
    }
    setTaps((t) => [...t, controller.time()])
    setFlash(true)
    window.clearTimeout(flashTimer.current)
    flashTimer.current = window.setTimeout(() => setFlash(false), 90)
  }

  const saveSync = async () => {
    if (!fit) return
    await storage().syncs.put({ songId: song.id, videoId: song.videoId!, offsetSec: fit.offsetSec, bpm: fit.bpm })
    navigate(`/songs/${song.id}/play`, { replace: true })
  }

  const enough = fit && taps.length >= 8
  const quality = !fit ? '' : fit.errorMs < 35 ? 'Great timing' : fit.errorMs < 70 ? 'Good enough' : 'A bit uneven, try again for a tighter sync'

  return (
    <main className="screen player-screen">
      <ScreenHeader title="Sync" back />
      <div className="video-frame" ref={host} />
      {error ? (
        <div className="notice stack" role="alert">
          <p>{error.message}</p>
          {error.blocked && (
            <button
              className="btn btn-primary"
              onClick={() => {
                onClearVideo()
                navigate(`/songs/${song.id}/video`, { replace: true })
              }}
            >
              Choose another video
            </button>
          )}
        </div>
      ) : (
        <>
          <p className="sync-help">
            {status === 'playing'
              ? taps.length === 0
                ? `Tap on beat 1 when the first chord (${displayChord(firstChord)}) starts, then on every beat.`
                : enough
                  ? 'Got it. Keep tapping to refine, or save.'
                  : `Keep tapping on every beat… (${taps.length})`
              : 'Tap the button to start the video, then tap along to the beat.'}
          </p>

          <button className={`tap-pad${flash ? ' flash' : ''}`} onPointerDown={tap} disabled={!controller}>
            {status === 'playing' ? 'TAP' : status === 'loading' ? 'Loading…' : 'Start video'}
          </button>

          {fit && (
            <p className="muted sync-stats">
              {fit.bpm.toFixed(1)} BPM · starts at {fit.offsetSec.toFixed(2)} s · {quality}
            </p>
          )}

          <div className="row sync-actions">
            <button
              className="btn btn-secondary"
              style={{ flex: 1 }}
              onClick={() => {
                setTaps([])
                controller?.seek(0)
              }}
            >
              Restart
            </button>
            <button className="btn btn-primary" style={{ flex: 2 }} disabled={!enough} onClick={() => void saveSync()}>
              Save &amp; play along
            </button>
          </div>
        </>
      )}
    </main>
  )
}
