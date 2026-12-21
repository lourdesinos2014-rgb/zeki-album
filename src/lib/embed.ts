export type Provider = 'spotify' | 'youtube' | 'other'

export interface ParsedLink {
  provider: Provider
  embedUrl: string | null
  /** alto sugerido del iframe en px (Spotify) */
  height: number
}

/** Convierte un enlace oficial de Spotify o YouTube en su reproductor oficial embebible. */
export function parseLink(raw: string): ParsedLink {
  const fallback: ParsedLink = { provider: 'other', embedUrl: null, height: 0 }
  let u: URL
  try {
    u = new URL(raw.trim())
  } catch {
    return fallback
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return fallback
  const host = u.hostname.replace(/^www\./, '')

  if (host === 'open.spotify.com') {
    const m = u.pathname.match(/\/(track|album|playlist|artist|episode|show)\/([A-Za-z0-9]+)/)
    if (!m) return { provider: 'spotify', embedUrl: null, height: 0 }
    const compact = m[1] === 'track' || m[1] === 'episode'
    return {
      provider: 'spotify',
      embedUrl: `https://open.spotify.com/embed/${m[1]}/${m[2]}`,
      height: compact ? 152 : 352,
    }
  }

  const isYt =
    host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com' || host === 'youtu.be'
  if (isYt) {
    let id: string | null = null
    if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0] || null
    else if (u.pathname === '/watch') id = u.searchParams.get('v')
    else {
      const m = u.pathname.match(/^\/(shorts|embed|live)\/([\w-]{11})/)
      if (m) id = m[2]
    }
    if (id && /^[\w-]{11}$/.test(id)) {
      return { provider: 'youtube', embedUrl: `https://www.youtube-nocookie.com/embed/${id}`, height: 0 }
    }
    const list = u.searchParams.get('list')
    if (list && /^[\w-]+$/.test(list)) {
      return {
        provider: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/videoseries?list=${list}`,
        height: 0,
      }
    }
    return { provider: 'youtube', embedUrl: null, height: 0 }
  }

  return fallback
}
