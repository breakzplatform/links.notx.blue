import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchProfile } from '../src/ui/profile'

describe('fetchProfile', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('returns the public profile', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ handle: 'alice.test', displayName: 'Alice' })))
    await expect(fetchProfile('did:plc:alice')).resolves.toEqual({ handle: 'alice.test', displayName: 'Alice', avatar: undefined })
  })

  it('returns null when the appview is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    await expect(fetchProfile('did:plc:alice')).resolves.toBeNull()
  })

  it('returns null for a body that is not JSON or not an object', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>')))
    await expect(fetchProfile('did:plc:alice')).resolves.toBeNull()
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(null)))
    await expect(fetchProfile('did:plc:alice')).resolves.toBeNull()
  })
})
