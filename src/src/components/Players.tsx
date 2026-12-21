import { useRef, useState } from 'react'
import { useSignedUrl } from '../lib/storage'
import { fmtTime, mediaName } from '../lib/media'
import type { LinkItem, MediaItem } from '../lib/types'
import { parseLink } from '../lib/embed'

export function Caption({
  title,
  date,
  text,
}: {
  title?: string | null
  date?: string | null
  text?: string | null
}) {
  if (!title && !date && !text) return null
  return (
    <div className="mt-2 space-y-1">
      {(title || date) && (
        <p className="font-mono text-[11px] uppercase tracking-widest text-ambar">
          {[title, date].filter(Boolean).join(' · ')}
        </p>
      )}
      {text && <p className="whitespace-pre-line font-serif text-sm leading-relaxed text-crema-dim">{text}</p>}
    </div>
  )
}

export function AudioPlayer({ media }: { media: MediaItem }) {
  const { url, error } = useSignedUrl(media.view_bucket, media.view_path)
  const ref = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [cur, setCur] = useState(0)
  const [dur, setDur] = useState(0)
  const [failed, setFailed] = useState(false)

  const toggle = () => {
    const a = ref.current
    if (!a) return
    if (a.paused) a.play().catch(() => setFailed(true))
    else a.pause()
  }

  return (
    <div className="rounded-md border border-crema/15 bg-carbon-2/80 p-4">
      <p className="mb-3 truncate font-mono text-[11px] uppercase tracking-widest text-ambar">
        {mediaName(media)}
        {media.date_label ? ` · ${media.date_label}` : ''}
      </p>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          disabled={!url}
          aria-label={playing ? 'Pausar audio' : 'Reproducir audio'}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ambar text-carbon disabled:opacity-40"
        >
          {playing ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <rect x="6" y="5" width="4" height="14" />
              <rect x="14" y="5" width="4" height="14" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>
        <div className="flex-1">
          <input
            type="range"
            min={0}
            max={dur || 0}
            step={0.1}
            value={cur}
            aria-label="Posición del audio"
            onChange={(e) => {
              const v = Number(e.target.value)
              if (ref.current) ref.current.currentTime = v
              setCur(v)
            }}
            className="w-full accent-[#d98e2b]"
          />
          <div className="flex justify-between font-mono text-[10px] text-crema-dim">
            <span>{fmtTime(cur)}</span>
            <span>{fmtTime(dur)}</span>
          </div>
        </div>
      </div>
      <audio
        ref={ref}
        src={url ?? undefined}
        preload="metadata"
        onTimeUpdate={(e) => setCur(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => setFailed(true)}
      />
      {(failed || error) && (
        <p role="alert" className="mt-3 text-xs text-crema-dim">
          Este audio no se pudo reproducir en este dispositivo (los audios de WhatsApp .opus pueden no
          funcionar en iPhone).{' '}
          {url && (
            <a href={url} target="_blank" rel="noreferrer" className="text-ambar underline">
              Abrir archivo
            </a>
          )}
        </p>
      )}
      {media.description && <Caption text={media.description} />}
    </div>
  )
}

export function VideoPlayer({ media, autoPlay = false }: { media: MediaItem; autoPlay?: boolean }) {
  const { url, error } = useSignedUrl(media.view_bucket, media.view_path)
  const [failed, setFailed] = useState(false)
  return (
    <div>
      <div className="overflow-hidden rounded-md bg-black">
        {url ? (
          <video
            src={url}
            controls
            playsInline
            preload="metadata"
            autoPlay={autoPlay}
            onError={() => setFailed(true)}
            className="max-h-[70vh] w-full"
          />
        ) : (
          <div className="flex aspect-video items-center justify-center font-mono text-xs uppercase tracking-widest text-crema-dim">
            {error ? 'No disponible' : 'Cargando video'}
          </div>
        )}
      </div>
      {failed && (
        <p role="alert" className="mt-2 text-xs text-crema-dim">
          Este video no se pudo reproducir en este dispositivo.{' '}
          {url && (
            <a href={url} target="_blank" rel="noreferrer" className="text-ambar underline">
              Abrir archivo
            </a>
          )}
        </p>
      )}
    </div>
  )
}

export function EmbedPlayer({ link }: { link: LinkItem }) {
  const parsed = parseLink(link.url)
  const label = link.title || (parsed.provider === 'spotify' ? 'Spotify' : parsed.provider === 'youtube' ? 'YouTube' : link.url)
  return (
    <div>
      {parsed.embedUrl ? (
        parsed.provider === 'youtube' ? (
          <div className="aspect-video overflow-hidden rounded-md bg-black">
            <iframe
              src={parsed.embedUrl}
              title={label}
              loading="lazy"
              allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="h-full w-full border-0"
            />
          </div>
        ) : (
          <iframe
            src={parsed.embedUrl}
            title={label}
            loading="lazy"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            height={parsed.height}
            className="w-full rounded-md border-0"
          />
        )
      ) : (
        <a
          href={link.url}
          target="_blank"
          rel="noreferrer noopener"
          className="block rounded-md border border-crema/20 p-4 font-mono text-xs uppercase tracking-widest text-ambar hover:border-ambar"
        >
          {label} ↗
        </a>
      )}
      <Caption title={link.title} text={link.description} />
    </div>
  )
}
