import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { SECTIONS } from '../lib/types'

export default function SectionMenu({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <motion.nav
      role="dialog"
      aria-modal="true"
      aria-label="Secciones"
      className="fixed inset-0 z-50 flex flex-col bg-bordo-2/95 pt-safe pb-safe"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="flex justify-end px-4">
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Cerrar menú"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-crema/30 text-xl"
        >
          ×
        </button>
      </div>
      <ul className="flex flex-1 flex-col justify-center gap-1 px-6">
        {SECTIONS.map((s, i) => (
          <motion.li
            key={s.key}
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05 + i * 0.06 }}
          >
            <Link
              to={`/s/${s.key}`}
              onClick={onClose}
              className="flex items-baseline gap-4 border-b border-crema/10 py-3 font-display text-5xl font-black uppercase leading-none text-crema transition-colors hover:text-ambar"
            >
              <span className="font-mono text-xs font-normal tracking-widest text-ambar">0{i + 1}</span>
              {s.short}
            </Link>
          </motion.li>
        ))}
      </ul>
    </motion.nav>
  )
}
