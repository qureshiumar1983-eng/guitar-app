import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { findChord } from '../../music/chords'
import { ChordDiagram } from './ChordDiagram'

describe('ChordDiagram', () => {
  it('describes the shape for screen readers', () => {
    render(<ChordDiagram chord={findChord('c')!} />)
    const img = screen.getByRole('img')
    expect(img).toHaveAccessibleName(/C chord diagram: low E muted, A fret 3 finger 3/)
  })

  it('shows the base fret for shapes up the neck', () => {
    const { container } = render(<ChordDiagram chord={findChord('cm')!} />)
    expect(container.querySelector('.cd-basefret')?.textContent).toBe('3')
    expect(container.querySelector('.cd-nut')).toBeNull()
  })
})
