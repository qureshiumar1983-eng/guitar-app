import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { BackIcon, MicIcon, PlayIcon } from '../../design/icons'
import { usePracticeTimer } from '../../progress/usePracticeTimer'
import { buildEvents, SongChordMatcher, SongListenChecker, summarise, type Graded, type ListenSummary, type Verdict } from '../../songs/listenCheck'
import { capoFor } from '../../songs/chart'
import { chordKey, displayChord, shapeFor } from '../../songs/chordSymbol'
import { beatAt, buildTimeline, nextChange, timeOfBeat } from '../../songs/timeline'
import { storage, type SongRecord, type VideoSync } from '../../storage'
import { ChordDiagram } from '../chords/ChordDiagram'
import { MIC_ERRORS, useListener } from '../lessons/useListener'
import '../chords/chords.css'
import { ChartView } from './ChartView'
import { useSong } from './useSong'
import { useVideo } from './useVideo'
import './songs.css'

const SPEEDS = [0.5, 0.75, 1] as const

export function PlayAlongScreen() {
  const { id = '' } = useParams()
  const [params] = useSearchParams()
  const { song, sync } = useSong(id)
  if (!song) return <main className="screen" />
  const practice = params.get('practice') === '1' || !song.videoId
  return <PlayAlong key={`${song.id}-${practice}-${sync?.updatedAt ?? 0}`} song={song} sync={sync} practice={practice} />
}

function PlayAlong({ song, sync, practice }: { song: SongRecord; sync?: VideoSync; practice: boolean }) {
  const navigate = useNavigate()
  const chart = song.chart
  const simplified = !!song.simplified && !!chart.simplified
  const timeline = useMemo(() => buildTimeline(chart, simplified), [chart, simplified])
  const per = timeline.beatsPerBar
  const clockOpts = useMemo(() => ({ bpm: chart.tempo, beatsPerBar: per }), [chart.tempo, per])
  const { host, controller, status, error } = useVideo(practice ? null : song.videoId!, clockOpts)

  const bpm = practice ? chart.tempo : (sync?.bpm ?? chart.tempo)
  // Practice mode: one bar of clicks before the first chord.
  const [offset, setOffset] = useState(practice ? (per * 60) / chart.tempo : (sync?.offsetSec ?? 0))
  const [speed, setSpeed] = useState<number>(1)
  const [loop, setLoop] = useState<number | null>(null)
  const [showLoops, setShowLoops] = useState(false)
  const [beat, setBeat] = useState(-1)
  const [countIn, setCountIn] = useState<number | null>(null)
  const loopRef = useRef(loop)
  loopRef.current = loop
  const chartBox = useRef<HTMLDivElement>(null)
  const speedRef = useRef(speed)
  speedRef.current = speed

  // Listening: judge each strum against the chart.
  const capo = capoFor(chart, simplified)
  const [askPhones, setAskPhones] = useState(false)
  const [marks, setMarks] = useState<Map<number, Verdict>>(new Map())
  const [last, setLast] = useState<Graded | null>(null)
  const [summary, setSummary] = useState<ListenSummary | null>(null)
  const checker = useMemo(() => {
    const songChords = [...new Set(timeline.beats.map((b) => b.chord))]
    return new SongListenChecker(buildEvents(timeline, offset, bpm), new SongChordMatcher(songChords, capo))
  }, [timeline, offset, bpm, capo])
  const session = useRef({ results: [] as Graded[], minSpeed: 1, playedSec: 0 })

  const mic = useListener((f) => {
    if (!controller || controller.status() !== 'playing') return
    const graded = checker.push({ t: controller.time(), rate: speedRef.current, onset: f.onset, level: f.level, chroma: f.chroma })
    if (graded.length === 0) return
    session.current.results.push(...graded)
    setLast(graded[graded.length - 1]!)
    setMarks((prev) => {
      const next = new Map(prev)
      for (const g of graded) next.set(g.event.beat, g.verdict)
      return next
    })
  })

  // Main clock loop: map media time to beats.
  useEffect(() => {
    if (!controller) return
    let raf = 0
    let lastIdx = -2
    let lastCount: number | null = null
    const tick = () => {
      const t = controller.time()
      const b = beatAt(t, offset, bpm)
      const span = loopRef.current !== null ? timeline.spans[loopRef.current] : null
      if (span && controller.status() === 'playing' && b >= span.endBeat) {
        controller.seek(timeOfBeat(span.startBeat - per, offset, bpm))
      }
      const idx = b < 0 ? -1 : Math.min(timeline.beats.length - 1, Math.floor(b))
      if (idx !== lastIdx) {
        lastIdx = idx
        setBeat(idx)
      }
      const c = b < 0 && b > -per ? Math.ceil(-b) : null
      if (c !== lastCount) {
        lastCount = c
        setCountIn(c)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [controller, offset, bpm, timeline, per])

  const playing = status === 'playing' || status === 'buffering'
  usePracticeTimer(playing)

  // Track how long was played, and the slowest speed used, for the run record.
  useEffect(() => {
    if (!playing) return
    session.current.minSpeed = Math.min(session.current.minSpeed, speed)
    const started = performance.now()
    return () => {
      session.current.playedSec += (performance.now() - started) / 1000
    }
  }, [playing, speed])

  /** Save the run (and show a summary when listening) on pause, end or leaving. */
  const saveRun = useRef<(show: boolean) => void>(() => {})
  saveRun.current = (show: boolean) => {
    const sess = session.current
    if (sess.playedSec < 20 && sess.results.length === 0) return
    const listened = sess.results.length >= 4
    const sum = listened ? summarise(sess.results) : null
    void storage().songProgress.recordRun(song.id, { accuracy: sum?.accuracy, graded: sum?.graded ?? 0, speed: sess.minSpeed })
    if (listened) {
      void storage().chordStats.record(
        sess.results.filter((r) => r.verdict !== 'missed').map((r) => ({ chord: chordKey(r.event.chord), correct: r.verdict !== 'wrong' })),
      )
    }
    session.current = { results: [], minSpeed: speedRef.current, playedSec: 0 }
    if (show && sum) setSummary(sum)
  }
  useEffect(() => {
    if (status === 'paused' || status === 'ended') saveRun.current(true)
  }, [status])
  useEffect(() => () => saveRun.current(false), [])

  const toggleListen = () => {
    if (mic.listening) {
      mic.stop()
      setLast(null)
    } else setAskPhones(true)
  }
  const startListening = () => {
    setAskPhones(false)
    setMarks(new Map())
    void mic.start()
  }

  const availableRates = controller?.rates() ?? [1]
  const changeSpeed = (r: number) => {
    setSpeed(r)
    controller?.setRate(r)
  }

  const chooseLoop = (i: number | null) => {
    setLoop(i)
    setShowLoops(false)
    if (i !== null && controller) {
      controller.seek(timeOfBeat(timeline.spans[i]!.startBeat - per, offset, bpm))
      controller.play()
    }
  }

  const nudge = (ms: number) => {
    const next = offset + ms / 1000
    setOffset(next)
    if (!practice && song.videoId) void storage().syncs.put({ songId: song.id, videoId: song.videoId, offsetSec: next, bpm })
  }

  const current = beat >= 0 ? timeline.beats[beat] : undefined
  const upcoming = nextChange(timeline, beat < 0 ? -1 : beat)
  const nowChord = current?.chord ?? timeline.beats[0]?.chord ?? ''
  const nowShape = shapeFor(nowChord)
  const currentSpan = beat >= 0 ? timeline.spans.findIndex((s) => beat >= s.startBeat && beat < s.endBeat) : -1

  return (
    <main className="player-screen playalong">
      <header className="playalong-head">
        <button className="icon-btn" onClick={() => navigate(-1)} aria-label="Back">
          <BackIcon />
        </button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="playalong-title">{chart.title}</div>
          <div className="muted small">
            {practice ? 'Click track' : chart.artist}
            {capo > 0 ? ` · Capo ${capo}` : ''}
            {simplified ? ' · Beginner chords' : ''}
          </div>
        </div>
        <button
          className={`btn ${mic.listening ? 'btn-primary' : 'btn-secondary'} listen-btn`}
          aria-pressed={mic.listening}
          onClick={toggleListen}
        >
          <MicIcon /> {mic.listening ? 'Listening' : 'Listen'}
        </button>
      </header>
      {mic.error && (
        <p className="notice" role="alert">
          {MIC_ERRORS[mic.error]}
        </p>
      )}

      {!practice && <div className="video-frame" ref={host} />}
      {error && (
        <p className="notice" role="alert">
          {error.message}{' '}
          {error.blocked && <Link to={`/songs/${song.id}/video`}>Choose another video</Link>}
        </p>
      )}
      {!practice && !sync && !error && (
        <p className="notice small">
          Not synced yet, so the chart may drift. <Link to={`/songs/${song.id}/sync`}>Sync now</Link>
        </p>
      )}

      <section className="now-next" aria-live="polite">
        <div className="now">
          <div className="now-label muted">{countIn ? `Starts in ${countIn}` : current ? 'Now' : 'First'}</div>
          <div className="now-chord">{displayChord(nowChord)}</div>
          {mic.listening && <VerdictBadge result={last} />}
          <div className="beat-dots">
            {Array.from({ length: per }, (_, k) => (
              <span key={k} className={current && current.beatInBar === k ? 'on' : ''} />
            ))}
          </div>
        </div>
        {nowShape && (
          <div className="now-diagram">
            <ChordDiagram chord={nowShape} />
          </div>
        )}
        <div className="next">
          <div className="now-label muted">{upcoming ? `Next in ${upcoming.inBeats}` : 'Last chord'}</div>
          <div className="next-chord">{upcoming ? displayChord(upcoming.beat.chord) : '—'}</div>
        </div>
      </section>

      <div className="chart-scroll" ref={chartBox}>
        <ChartView timeline={timeline} current={beat} loopSpan={loop} scrollRef={chartBox} marks={mic.listening || summary ? marks : undefined} />
      </div>

      <footer className="player-controls">
        <div className="row">
          <div className="segmented speed" role="group" aria-label="Speed">
            {SPEEDS.map((r) => (
              <button
                key={r}
                aria-pressed={speed === r}
                disabled={!availableRates.includes(r)}
                onClick={() => changeSpeed(r)}
              >
                {r * 100}%
              </button>
            ))}
          </div>
          <button className={`btn ${loop !== null ? 'btn-primary' : 'btn-secondary'} loop-btn`} onClick={() => setShowLoops(true)}>
            {loop !== null ? `⟲ ${timeline.spans[loop]!.label}` : '⟲ Loop'}
          </button>
        </div>
        <div className="row">
          {!practice && (
            <button className="icon-btn small-btn" onClick={() => nudge(-50)} aria-label="Chart earlier by 50 milliseconds">
              −
            </button>
          )}
          <button
            className="btn btn-primary btn-lg"
            style={{ flex: 1 }}
            disabled={!controller || !!error}
            onClick={() => (playing ? controller?.pause() : controller?.play())}
          >
            {playing ? 'Pause' : (
              <>
                <PlayIcon /> Play
              </>
            )}
          </button>
          {!practice && (
            <button className="icon-btn small-btn" onClick={() => nudge(50)} aria-label="Chart later by 50 milliseconds">
              +
            </button>
          )}
        </div>
        {!practice && <p className="muted small" style={{ textAlign: 'center' }}>− / + move the chart if it runs ahead or behind</p>}
      </footer>

      {askPhones && (
        <div className="sheet-backdrop" onClick={() => setAskPhones(false)}>
          <div className="sheet stack" role="dialog" aria-label="Use headphones" onClick={(e) => e.stopPropagation()}>
            <h2>🎧 Put headphones on</h2>
            <p className="muted">
              The app listens through the microphone. With headphones it hears only your guitar, not the {practice ? 'click track' : 'song'}.
            </p>
            <button className="btn btn-primary btn-lg btn-block" onClick={startListening}>
              I'm wearing headphones
            </button>
            <button className="btn btn-ghost btn-block" onClick={() => setAskPhones(false)}>
              Not now
            </button>
          </div>
        </div>
      )}

      {summary && (
        <div className="sheet-backdrop" onClick={() => setSummary(null)}>
          <div className="sheet stack" role="dialog" aria-label="How it went" onClick={(e) => e.stopPropagation()}>
            <h2>{summary.accuracy >= 80 ? 'Great playing!' : summary.accuracy >= 50 ? 'Getting there' : 'Keep at it'}</h2>
            <p className="summary-score">
              <span className="big-num">{summary.accuracy}%</span>
              <span className="muted"> of {summary.graded} chords</span>
            </p>
            <ul className="summary-list">
              <li className="v-right">✓ Right: {summary.right}</li>
              <li className="v-late">⏱ Late: {summary.late}</li>
              <li className="v-wrong">✗ Wrong chord: {summary.wrong}</li>
              <li className="v-missed">– Missed: {summary.missed}</li>
            </ul>
            {speed < 1 && summary.accuracy >= 80 && <p className="muted">Try the next speed up when you're ready.</p>}
            <button className="btn btn-primary btn-lg btn-block" onClick={() => setSummary(null)}>
              Keep practising
            </button>
          </div>
        </div>
      )}

      {showLoops && (
        <div className="sheet-backdrop" onClick={() => setShowLoops(false)}>
          <div className="sheet" role="dialog" aria-label="Loop a section" onClick={(e) => e.stopPropagation()}>
            <h2>Loop a section</h2>
            <div className="stack">
              {timeline.spans.map((s, i) => (
                <button key={i} className={`btn btn-block ${loop === i ? 'btn-primary' : 'btn-secondary'}${i === currentSpan ? ' current-span' : ''}`} onClick={() => chooseLoop(i)}>
                  {s.label}
                </button>
              ))}
              <button className="btn btn-ghost btn-block" onClick={() => chooseLoop(null)}>
                No loop
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

const VERDICT_TEXT: Record<Verdict, { icon: string; label: string }> = {
  right: { icon: '✓', label: 'Right' },
  late: { icon: '⏱', label: 'Late' },
  wrong: { icon: '✗', label: 'Wrong' },
  missed: { icon: '–', label: 'Missed' },
}

function VerdictBadge({ result }: { result: Graded | null }) {
  if (!result) return <div className="verdict muted small">Listening…</div>
  const v = VERDICT_TEXT[result.verdict]
  const extra = result.verdict === 'wrong' && result.heard ? ` (heard ${displayChord(result.heard)})` : ''
  return (
    <div key={result.event.n + result.verdict} className={`verdict v-${result.verdict}`}>
      {v.icon} {v.label}
      {extra}
    </div>
  )
}
