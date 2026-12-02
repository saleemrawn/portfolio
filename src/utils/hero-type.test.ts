import { describe, expect, it } from 'vitest'
import { heroLineWidth } from './hero-type'

describe('heroLineWidth', () => {
  it('sums Space Grotesk Bold advances for ASCII text', () => {
    expect(heroLineWidth('Saleem Rawn')).toBeCloseTo(6.322, 3)
    expect(heroLineWidth('Software Developer')).toBeCloseTo(9.556, 3)
  })

  it('applies tracking once per character', () => {
    expect(heroLineWidth('ab', -0.05)).toBeCloseTo(0.578 + 0.638 - 0.1, 3)
  })

  it('falls back to safe widths outside ASCII', () => {
    expect(heroLineWidth('é')).toBeCloseTo(0.68, 3)
    expect(heroLineWidth('漢')).toBe(1)
  })

  it('returns zero for an empty line', () => {
    expect(heroLineWidth('')).toBe(0)
  })
})
