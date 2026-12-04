/** Extract an 11-character video id from any common YouTube link, or a bare id. */
export function parseVideoId(input: string): string | null {
  const s = input.trim()
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s
  try {
    const u = new URL(s.startsWith('http') ? s : `https://${s}`)
    const host = u.hostname.replace(/^www\.|^m\.|^music\./, '')
    let id: string | null = null
    if (host === 'youtu.be') id = u.pathname.slice(1, 12)
    else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      id = u.searchParams.get('v')
      const m = /^\/(?:embed|shorts|live|v)\/([A-Za-z0-9_-]{11})/.exec(u.pathname)
      if (!id && m) id = m[1]!
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null
  } catch {
    return null
  }
}

export interface VideoResult {
  videoId: string
  title: string
  channel: string
  thumbnail: string
}

export const youtubeApiKey = (): string | undefined => import.meta.env.VITE_YOUTUBE_API_KEY || undefined

/**
 * Search via the sync server, which holds the key (signed-in users only).
 * Same results as `searchVideos`: embeddable videos only.
 */
export async function searchVideosViaServer(query: string): Promise<VideoResult[]> {
  const { authFetch } = await import('../sync/api')
  const res = await authFetch(`/api/youtube/search?q=${encodeURIComponent(query)}`)
  return (await res.json()) as VideoResult[]
}

/** YouTube Data API v3 search, embeddable videos only. */
export async function searchVideos(query: string, key = youtubeApiKey()): Promise<VideoResult[]> {
  if (!key) return searchVideosViaServer(query)
  const params = new URLSearchParams({
    part: 'snippet',
    type: 'video',
    videoEmbeddable: 'true',
    maxResults: '12',
    q: query,
    key,
  })
  const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`)
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null
    throw new Error(body?.error?.message ?? `YouTube search failed (${res.status})`)
  }
  const data = (await res.json()) as {
    items: { id: { videoId: string }; snippet: { title: string; channelTitle: string; thumbnails: { medium?: { url: string }; default?: { url: string } } } }[]
  }
  return data.items.map((it) => ({
    videoId: it.id.videoId,
    title: decodeEntities(it.snippet.title),
    channel: decodeEntities(it.snippet.channelTitle),
    thumbnail: it.snippet.thumbnails.medium?.url ?? it.snippet.thumbnails.default?.url ?? thumbnailUrl(it.id.videoId),
  }))
}

export function thumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`
}

function decodeEntities(s: string): string {
  const el = document.createElement('textarea')
  el.innerHTML = s
  return el.value
}
