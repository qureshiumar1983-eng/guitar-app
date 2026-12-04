import { NavLink } from 'react-router-dom'
import { ChordIcon, HomeIcon, LearnIcon, SongsIcon, TunerIcon } from '../design/icons'

const items = [
  { to: '/', label: 'Home', icon: HomeIcon, end: true },
  { to: '/tuner', label: 'Tuner', icon: TunerIcon },
  { to: '/chords', label: 'Chords', icon: ChordIcon },
  { to: '/learn', label: 'Learn', icon: LearnIcon },
  { to: '/songs', label: 'Songs', icon: SongsIcon },
]

export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Main">
      {items.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end}>
          <Icon />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
