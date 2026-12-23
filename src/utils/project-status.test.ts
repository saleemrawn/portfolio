import { describe, expect, it } from 'vitest'
import { projectStatus } from './project-status'

describe('projectStatus', () => {
  it('has no status without a deployed URL', () => {
    expect(projectStatus({ isActive: true })).toBeUndefined()
    expect(projectStatus({})).toBeUndefined()
  })

  it('is live when an active project has a URL', () => {
    expect(projectStatus({ isActive: true, url: 'https://example.com' })).toBe('live')
    expect(projectStatus({ url: 'https://example.com' })).toBe('live')
  })

  it('is archived when inactive, with or without a URL', () => {
    expect(projectStatus({ isActive: false })).toBe('archived')
    expect(projectStatus({ isActive: false, url: 'https://example.com' })).toBe('archived')
  })
})
