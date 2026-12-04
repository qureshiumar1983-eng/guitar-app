import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { BackIcon } from '../design/icons'

export function ScreenHeader({ title, back, action }: { title: string; back?: boolean; action?: ReactNode }) {
  const navigate = useNavigate()
  return (
    <header className="screen-header">
      {back && (
        <button className="icon-btn" onClick={() => navigate(-1)} aria-label="Back">
          <BackIcon />
        </button>
      )}
      <h1>{title}</h1>
      {action}
    </header>
  )
}
