import { useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useAuth } from '../lib/auth'
import { useContent } from '../lib/content'
import { isSectionKey, SECTIONS, type MediaItem } from '../lib/types'
import { mediaName } from '../lib/media'
import SignedImg from '../components/SignedImg'
import Lightbox from '../components/Lightbox'
import { AudioPlayer, EmbedPlayer } from '../components/Players'
import { NoteCard } from '../components/ItemView'
import { EmptyNote, ErrorBox, Spinner } from '../components/Feedback'

function Frame({ m, onOpen }: { m: MediaItem; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Abrir ${mediaName(m)}`}
      className="relative h-52 w-40 shrink-0 snap-center overflow-hidden rounded-[2px] bg-carbon-3 ring-1 ring-crema/10"
    >
      {m.kind === 'photo' ? (
        <SignedImg
          bucket="media"
          path={m.thumb_path ?? m.view_path}
          alt={m.title || m.description || 'Fotografía'}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-b from-bordo-2 to-carbon p-3">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-ambar text-ambar">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
          <span className="line-clamp-2 text-center font-mono text-[10px] uppercase tracking-widest text-crema-dim">
            {mediaName(m)}
          </span>
        </span>
      )}
      {(m.title || m.date_label) && m.kind === 'photo' && (
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-2 pt-6 text-left font-mono text-[10px] uppercase tracking-widest text-crema">
          {[m.title, m.date_label].filter(Boolean).join(' · ')}
        </span>
      )}
    </button>
  )
}

export default function SectionPage() {
  const { key = '' } = useParams()
  const { configured, loading: aLoading, role } = useAuth()
  const { albums, media, links, notes, loading, error, reload } = useContent()
  const [filter, setFilter] = useState<string>('all')
  const [lb, setLb] = useState<{ items: MediaItem[]; index: number } | null>(null)

  const section = isSectionKey(key) ? SECTIONS.find((s) => s.key === key)! : null
  const secAlbums = useMemo(() => (section ? albums.filter((a) => a.section === section.key) : []), [albums, section])
  const secNotes = useMemo(() => (section ? notes.filter((n) => n.section === section.key) : []), [notes, section])

  if (!section) return <Navigate to="/" replace />
  if (!configured) {
    return (
      <Shell title={section.title}>
        <EmptyNote>Supabase todavía no está configurado, por eso no hay contenido para mostrar.</EmptyNote>
      </Shell>
    )
  }
  if (aLoading) {
    return (
      <Shell title={section.title}>
        <Spinner />
      </Shell>
    )
  }
  if (!role) return <Navigate to="/" replace />

  const visibleAlbums = filter === 'all' ? secAlbums : secAlbums.filter((a) => a.id === filter)
  const hasAnything =
    secNotes.length > 0 ||
    secAlbums.some(
      (a) => media.some((m) => m.album_id === a.id) || links.some((l) => l.album_id === a.id),
    )

  return (
    <Shell title={section.title}>
      {loading && <Spinner />}
      {error && <ErrorBox message={error} onRetry={() => void reload()} />}

      {!loading && !error && !hasAnything && (
        <EmptyNote>Esta sección todavía no tiene recuerdos. Se van a sumar desde el panel.</EmptyNote>
      )}

      {secAlbums.length > 1 && (
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1" role="tablist" aria-label="Álbumes">
          {[{ id: 'all', title: 'Todo' }, ...secAlbums].map((a) => (
            <button
              key={a.id}
              type="button"
              role="tab"
              aria-selected={filter === a.id}
              onClick={() => setFilter(a.id)}
              className={`shrink-0 rounded-full border px-4 py-2 font-mono text-[11px] uppercase tracking-widest ${
                filter === a.id ? 'border-ambar bg-ambar text-carbon' : 'border-crema/25 text-crema-dim'
              }`}
            >
              {a.title}
            </button>
          ))}
        </div>
      )}

      {visibleAlbums.map((album, ai) => {
        const items = media.filter((m) => m.album_id === album.id)
        const visual = items.filter((m) => m.kind !== 'audio')
        const audios = items.filter((m) => m.kind === 'audio')
        const albumLinks = links.filter((l) => l.album_id === album.id)
        if (items.length === 0 && albumLinks.length === 0) return null
        return (
          <motion.section
            key={album.id}
            className="space-y-4"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.6, delay: ai * 0.04 }}
          >
            <div>
              <h2 className="font-display text-3xl font-extrabold uppercase leading-none">{album.title}</h2>
              {album.description && (
                <p className="mt-1 font-serif text-sm italic text-crema-dim">{album.description}</p>
              )}
            </div>

            {visual.length > 0 && (
              <div className="film -mx-5">
                <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto px-5">
                  {visual.map((m, i) => (
                    <Frame key={m.id} m={m} onOpen={() => setLb({ items: visual, index: i })} />
                  ))}
                </div>
              </div>
            )}

            {audios.map((m) => (
              <AudioPlayer key={m.id} media={m} />
            ))}
            {albumLinks.map((l) => (
              <EmbedPlayer key={l.id} link={l} />
            ))}
          </motion.section>
        )
      })}

      {filter === 'all' && secNotes.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-3xl font-extrabold uppercase leading-none">Textos</h2>
          {secNotes.map((n) => (
            <NoteCard key={n.id} note={n} />
          ))}
        </section>
      )}

      <AnimatePresence>
        {lb && (
          <Lightbox
            items={lb.items}
            index={lb.index}
            onIndex={(i) => setLb({ ...lb, index: i })}
            onClose={() => setLb(null)}
          />
        )}
      </AnimatePresence>
    </Shell>
  )
}

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="relative z-10 mx-auto min-h-[100dvh] max-w-2xl px-5 pb-safe">
      <header className="sticky top-0 z-20 -mx-5 flex items-center gap-3 bg-carbon/90 px-5 pb-3 pt-safe backdrop-blur">
        <Link
          to="/"
          aria-label="Volver al inicio"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-crema/25 text-lg"
        >
          ←
        </Link>
        <h1 className="font-display text-4xl font-black uppercase leading-none">{title}</h1>
      </header>
      <main className="space-y-8 pt-4">{children}</main>
    </div>
  )
}
