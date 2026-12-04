import { Link } from 'react-router-dom'
import { ScreenHeader } from '../../app/ScreenHeader'

export function ComingSoon({ title, text }: { title: string; text: string }) {
  return (
    <main className="screen">
      <ScreenHeader title={title} />
      <div className="card empty stack">
        <p style={{ fontSize: 'var(--text-lg)' }}>{text}</p>
        <Link to="/chords" className="btn btn-secondary">
          Practise chords meanwhile
        </Link>
      </div>
    </main>
  )
}
