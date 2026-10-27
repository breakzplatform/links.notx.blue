import { PUBLIC_APPVIEW } from '../lib/config'

export type PublicProfile = {
  handle: string
  displayName?: string
  avatar?: string
}

export async function fetchProfile(did: string): Promise<PublicProfile | null> {
  const url = new URL('/xrpc/app.bsky.actor.getProfile', PUBLIC_APPVIEW)
  url.searchParams.set('actor', did)
  // The header is decorative, so any appview failure falls back to no profile
  // instead of failing the link list it loads alongside.
  let body: { handle?: unknown; displayName?: unknown; avatar?: unknown }
  try {
    const response = await fetch(url)
    if (!response.ok) return null
    body = await response.json()
  } catch {
    return null
  }
  if (body === null || typeof body !== 'object') return null
  if (typeof body.handle !== 'string' || body.handle.length === 0) return null
  return {
    handle: body.handle,
    displayName: typeof body.displayName === 'string' ? body.displayName : undefined,
    avatar: typeof body.avatar === 'string' ? body.avatar : undefined,
  }
}
