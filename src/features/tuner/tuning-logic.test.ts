import { describe, expect, it } from 'vitest'
import { STANDARD_TUNING } from '../../music/tuning'
import { evaluate, instruction } from './tuning-logic'

describe('tuning logic', () => {
  it('reports in tune within 5 cents', () => {
    const r = evaluate(110.2, null)
    expect(r.target.label).toBe('A')
    expect(r.direction).toBe('in-tune')
    expect(instruction(r)).toBe('In tune')
  })

  it('tells you to tighten a flat string', () => {
    const r = evaluate(107, null)
    expect(r.direction).toBe('flat')
    expect(instruction(r)).toMatch(/tighten/i)
  })

  it('measures against a locked string even when far away', () => {
    const lowE = STANDARD_TUNING[0]!
    const r = evaluate(98, lowE) // G2, way above E2
    expect(r.target.number).toBe(6)
    expect(r.direction).toBe('sharp')
    expect(instruction(r)).toMatch(/too high/i)
  })
})
