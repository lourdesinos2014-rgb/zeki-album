import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useContent } from '../lib/content'
import { sectionTitle, type MediaItem, type Pin } from '../lib/types'
import ItemView from './ItemView'
import Lightbox from './Lightbox'
import PinIcon from './PinIcon'
import { EmptyNote, ErrorBox, Spinner } from './Feedback'

export default function PinSheet({
  pin,
  preview,
  onClose,
}: {
  pin: Pin
  preview: boolean
  onClose: () => void
}) {
  const { itemsForPin, loading, error, reload } = useContent()
  const items = useMemo(() => (preview ? [] : itemsForPin(pin.id)), [preview, itemsForPin, pin.id])
  const photos = useMemo(
    () => items.flatMap((i) => (i.kind === 'media' && i.media.kind === 'photo' ? [i.media] : [])),
    [items],
  )
  const [lb, setLb] = useState<number | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && lb === null) onClose()
    }
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [onClose, lb])

  const openMedia = (m: MediaItem) => {
    const i = photos.findIndex((p) => p.id === m.id)
    if (i >= 0) setLb(i)
  }

  return (
    <>
      <motion.div
        className="fixed inset-0 z-40 bg-black/70"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        aria-hidden="true"
      />
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-label={pin.label}
        className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[88dvh] max-w-2xl flex-col rounded-t-2xl border border-b-0 border-crema/15 bg-carbon-2 shadow-2xl"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 260 }}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={(_, info) => {
          if (info.offset.y > 120 || info.velocity.y > 600) onClose()
        }}
      >
        <div className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-crema/25" aria-hidden="true" />
        <header className="flex items-center gap-3 px-5 pb-3 pt-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-bordo text-crema">
            <PinIcon name={pin.icon} size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-3xl font-extrabold uppercase leading-none">{pin.label}</h2>
            {pin.section && (
              <Link
                to={`/s/${pin.section}`}
                className="font-mono text-[11px] uppercase tracking-widest text-ambar underline-offset-4 hover:underline"
              >
                Ver {sectionTitle(pin.section).toLowerCase()} →
              </Link>
            )}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-crema/25 text-xl"
          >
            ×
          </button>
        </header>

        <div className="space-y-6 overflow-y-auto px-5 pb-safe pt-2" style={{ overscrollBehavior: 'contain' }}>
          {preview ? (
            <EmptyNote>
              Vista previa del diseño. Cuando Supabase esté conectado y se carguen recuerdos, van a aparecer
              acá.
            </EmptyNote>
          ) : loading ? (
            <Spinner />
          ) : error ? (
            <ErrorBox message={error} onRetry={() => void reload()} />
          ) : items.length === 0 ? (
            <EmptyNote>Todavía no hay recuerdos en este pin. Se pueden sumar desde el panel.</EmptyNote>
          ) : (
            items.map((it) => <ItemView key={it.pinItemId} item={it} onOpenMedia={openMedia} />)
          )}
        </div>
      </motion.section>

      <AnimatePresence>
        {lb !== null && photos.length > 0 && (
          <Lightbox items={photos} index={Math.min(lb, photos.length - 1)} onIndex={setLb} onClose={() => setLb(null)} />
        )}
      </AnimatePresence>
    </>
  )
}
