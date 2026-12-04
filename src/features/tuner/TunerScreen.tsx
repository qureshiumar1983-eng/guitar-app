import { useEffect, useState } from 'react'
import { ScreenHeader } from '../../app/ScreenHeader'
import { useWakeLock } from '../../app/useWakeLock'
import { CheckIcon, MicIcon, PlayIcon } from '../../design/icons'
import { playNote } from '../../audio/synth'
import { noteName, octave, prettyNote } from '../../music/notes'
import { STANDARD_TUNING, type GuitarString } from '../../music/tuning'
import { storage } from '../../storage'
import { instruction, IN_TUNE_CENTS } from './tuning-logic'
import { useTuner } from './useTuner'
import { Gauge } from './Gauge'
import './tuner.css'

const ERRORS = {
  denied: 'Microphone access was blocked. On iPhone go to Settings › Safari › Microphone (or tap “aA” in the address bar › Website Settings) and allow it, then try again.',
  insecure: 'The microphone only works over HTTPS. Open the app from its https:// address (see the README).',
  unavailable: 'No microphone was found, or it is in use by another app.',
}

export function TunerScreen() {
  const [locked, setLocked] = useState<GuitarString | null>(null)
  const [a4, setA4] = useState(440)
  const { status, error, result, stale, tuned, start, stop } = useTuner(locked, a4)
  useWakeLock(status === 'listening')

  useEffect(() => {
    storage().settings.get().then((s) => setA4(s.a4)).catch(() => {})
  }, [])

  const listening = status === 'listening'
  const active = listening && result && !stale
  const target = locked ?? (active ? result.target : null)
  const cents = active ? result.cents : 0
  const state = active ? result.direction : 'idle'

  const pickString = (s: GuitarString) => {
    setLocked((cur) => (cur?.number === s.number ? null : s))
    void playNote(s.midi)
  }

  return (
    <main className="screen tuner">
      <ScreenHeader title="Tuner" />

      <section className={`tuner-display state-${state}`} aria-live="polite">
        <Gauge cents={cents} active={!!active} inTuneCents={IN_TUNE_CENTS} />
        <div className="tuner-note">
          {active ? (
            <>
              <span className="tuner-note-name">{prettyNote(noteName(result.detectedMidi))}</span>
              <span className="tuner-note-octave">{octave(result.detectedMidi)}</span>
            </>
          ) : (
            <span className="tuner-note-name dim">{target ? prettyNote(target.label) : '–'}</span>
          )}
        </div>
        <p className="tuner-instruction">
          {!listening && 'Tap Start, then play one string'}
          {listening && !active && (locked ? `Play the ${ordinal(locked.number)} string (${locked.label})` : 'Play one open string')}
          {active && (
            <>
              {result.direction === 'in-tune' && <CheckIcon />}
              {instruction(result)}
            </>
          )}
        </p>
        <p className="tuner-detail muted">
          {active ? `${cents > 0 ? '+' : ''}${Math.round(cents)} cents · ${result.freq.toFixed(1)} Hz` : `Standard tuning · A = ${a4} Hz`}
        </p>
      </section>

      <section aria-label="Strings">
        <div className="string-row">
          {STANDARD_TUNING.map((s) => {
            const isTarget = target?.number === s.number
            const isLocked = locked?.number === s.number
            return (
              <button
                key={s.number}
                className={`string-btn${isTarget ? ' target' : ''}${isLocked ? ' locked' : ''}`}
                onClick={() => pickString(s)}
                aria-pressed={isLocked}
                aria-label={`${ordinal(s.number)} string, ${s.label}${tuned.has(s.number) ? ', tuned' : ''}`}
              >
                <span className="string-label">{s.label}</span>
                <span className="string-num">{s.number}</span>
                {tuned.has(s.number) && (
                  <span className="string-tuned">
                    <CheckIcon />
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <p className="muted string-hint">
          {locked ? (
            <>
              Locked to {locked.label}. Tap it again for auto.{' '}
              <button className="link-btn" onClick={() => void playNote(locked.midi)}>
                <PlayIcon /> Hear it
              </button>
            </>
          ) : (
            'Auto mode. Tap a string to lock it.'
          )}
        </p>
      </section>

      {status === 'error' && error && <p className="notice">{ERRORS[error]}</p>}

      <div className="tuner-action sticky-action">
        {listening ? (
          <button className="btn btn-secondary btn-block btn-lg" onClick={stop}>
            Stop
          </button>
        ) : (
          <button className="btn btn-primary btn-block btn-lg" onClick={() => void start()} disabled={status === 'starting'}>
            <MicIcon /> {status === 'starting' ? 'Starting…' : 'Start tuner'}
          </button>
        )}
      </div>
    </main>
  )
}

function ordinal(n: number): string {
  return ['', '1st', '2nd', '3rd', '4th', '5th', '6th'][n] ?? `${n}th`
}
