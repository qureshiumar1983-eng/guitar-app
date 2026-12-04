import { describe, expect, it } from 'vitest'
import { chordAccuracy, lastDays, practiceStreak } from './stats'

const day = (date: string, seconds: number) => ({ date, seconds, updatedAt: 0 })

describe('practiceStreak', () => {
  it('counts consecutive days ending today', () => {
    expect(practiceStreak([day('2026-03-01', 300), day('2026-03-02', 90), day('2026-03-03', 600)], '2026-03-03')).toBe(3)
  })
  it('still counts when today has no practice yet', () => {
    expect(practiceStreak([day('2026-03-01', 300), day('2026-03-02', 90)], '2026-03-03')).toBe(2)
  })
  it('breaks on a missed day and ignores very short sessions', () => {
    expect(practiceStreak([day('2026-03-01', 300), day('2026-03-03', 300)], '2026-03-04')).toBe(1)
    expect(practiceStreak([day('2026-03-03', 30)], '2026-03-03')).toBe(0)
  })
  it('crosses month boundaries', () => {
    expect(practiceStreak([day('2026-02-28', 100), day('2026-03-01', 100)], '2026-03-01')).toBe(2)
  })
})

describe('lastDays', () => {
  it('fills gaps with zero, oldest first', () => {
    const d = lastDays([day('2026-03-07', 600), day('2026-03-05', 125)], 7, '2026-03-07')
    expect(d.map((x) => x.date)).toEqual(['2026-03-01', '2026-03-02', '2026-03-03', '2026-03-04', '2026-03-05', '2026-03-06', '2026-03-07'])
    expect(d.map((x) => x.minutes)).toEqual([0, 0, 0, 0, 2, 0, 10])
  })
})

describe('chordAccuracy', () => {
  it('orders weakest first and drops chords with few attempts', () => {
    const r = chordAccuracy([
      { chord: 'G', attempts: 10, correct: 9, updatedAt: 0 },
      { chord: 'F', attempts: 8, correct: 2, updatedAt: 0 },
      { chord: 'C', attempts: 2, correct: 0, updatedAt: 0 },
    ])
    expect(r).toEqual([
      { chord: 'F', attempts: 8, accuracy: 25 },
      { chord: 'G', attempts: 10, accuracy: 90 },
    ])
  })
})
