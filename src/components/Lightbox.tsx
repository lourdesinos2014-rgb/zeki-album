import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { MediaItem } from '../lib/types'
import StorageImg from './StorageImg'
import { Caption, VideoPlayer } from './Players'

export default function Lightbox({
  items,
  index,
  onClose,
  onIndex,
}: {
  items: MediaItem[]
  index: number
  onClose: () => void
  onIndex: (i: number) => void
}) {
  const m = items[index]
  const closeRef = useRef<HTMLButtonElement>(null)
  const prev = () => onIndex((index - 1 + items.length) % items.length)
  const next = () => onIndex((index + 1) % items.length)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (items.length > 1 && e.key === 'ArrowLeft') prev()
      if (items.length > 1 && e.key === 'ArrowRight') next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, items.length])

  if (!m) return null

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Visor"
      className="fixed inset-0 z-[70] flex flex-col bg-carbon/95 pt-safe pb-safe"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="flex items-center justify-between px-4 pb-2">
        <span className="font-mono text-xs uppercase tracking-widest text-crema-dim">
          {index + 1} / {items.length}
        </span>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Cerrar visor"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-crema/25 text-xl"
        >
          ×
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-3">
        <AnimatePresence mode="wait">
          <motion.div
            key={m.id}
            className="flex max-h-full w-full flex-col items-center"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            drag={m.kind === 'photo' && items.length > 1 ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.4}
            onDragEnd={(_, info) => {
              if (info.offset.x > 80) prev()
              else if (info.offset.x < -80) next()
            }}
          >
            {m.kind === 'photo' ? (
              <StorageImg
                bucket={m.view_bucket}
                path={m.view_path}
                alt={m.title || m.description || 'Fotografía'}
                className="max-h-[72vh] w-auto max-w-full rounded-sm object-contain"
              />
            ) : (
              <div className="w-full max-w-3xl">
                <VideoPlayer media={m} />
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Anterior"
              className="absolute left-1 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-crema/25 bg-carbon/70 sm:flex"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Siguiente"
              className="absolute right-1 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-crema/25 bg-carbon/70 sm:flex"
            >
              ›
            </button>
          </>
        )}
      </div>

      <div className="mx-auto w-full max-w-3xl px-4 pt-2">
        <Caption title={m.title} date={m.date_label} text={m.description} />
      </div>
    </motion.div>
  )
}
