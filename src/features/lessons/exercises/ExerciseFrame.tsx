import type { ReactNode } from 'react'
import { MicIcon } from '../../../design/icons'
import type { MicError } from '../../../audio/mic'
import { MIC_ERRORS } from '../useListener'

interface Props {
  listening: boolean
  error: MicError | null
  prompt: string
  onStart: () => void
  onSkip: () => void
  startLabel?: string
  children: ReactNode
  footer?: ReactNode
}

/** Common layout: target display, then one main action. */
export function ExerciseFrame({ listening, error, prompt, onStart, onSkip, startLabel = 'Start listening', children, footer }: Props) {
  return (
    <div className="exercise">
      <p className="exercise-prompt">{prompt}</p>
      {children}
      {error && <p className="notice">{MIC_ERRORS[error]}</p>}
      <div className="sticky-action stack">
        {!listening && (
          <>
            <button className="btn btn-primary btn-block btn-lg" onClick={onStart}>
              <MicIcon /> {startLabel}
            </button>
            <button className="link-btn exercise-skip" onClick={onSkip}>
              Can’t play out loud right now? Mark as done
            </button>
          </>
        )}
        {listening && footer}
      </div>
    </div>
  )
}

export function ListeningBadge() {
  return (
    <span className="listening-badge" role="status">
      <span className="pulse" /> Listening
    </span>
  )
}
