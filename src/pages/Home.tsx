import { useCallback, useState, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion'
import { useAuth } from '../lib/auth'
import { useContent } from '../lib/content'
import { PREVIEW_PINS } from '../lib/seedPins'
import type { Pin } from '../lib/types'
import PinIcon from '../components/PinIcon'
import PinSheet from '../components/PinSheet'
import SectionMenu from '../components/SectionMenu'
import LoginForm from '../components/LoginForm'
import { ErrorBox, Spinner } from '../components/Feedback'

const PIN_STYLES = [
  'bg-gradient-to-br from-rojo to-bordo text-crema',
  'bg-gradient-to-br from-ambar to-ambar-2 text-carbon',
  'bg-gradient-to-br from-crema to-crema-dim text-carbon',
  'bg-gradient-to-br from-bordo to-bordo-2 text-crema',
]

function Title({ reduce }: { reduce: boolean }) {
  return (
    <div className="relative select-none text-center">
      <motion.div
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 h-[60%] w-[90%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ambar/30 blur-3xl"
        animate={reduce ? undefined : { opacity: [0.35, 0.7, 0.45, 0.65, 0.35] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
      />
      <h1
        className="relative font-display font-black uppercase leading-[0.8] tracking-tight text-crema"
        style={{ fontSize: 'clamp(7rem, 38vw, 22rem)', textShadow: '0 4px 0 #5c1a22, 0 0 40px rgba(217,142,43,.25)' }}
        aria-label="Zeki"
      >
        {'ZEKI'.split('').map((c, i) => (
          <motion.span
            key={i}
            aria-hidden="true"
            className="inline-block"
            initial={{ opacity: 0, y: 40, filter: 'blur(12px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ delay: 0.2 + i * 0.12, duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {c}
          </motion.span>
        ))}
      </h1>
      <motion.p
        className="relative mt-3 font-mono text-[11px] uppercase tracking-[0.4em] text-ambar"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.1, duration: 1 }}
      >
        Álbum digital
      </motion.p>
    </div>
  )
}

function FloatingPin({
  pin,
  index,
  mx,
  my,
  reduce,
  onOpen,
}: {
  pin: Pin
  index: number
  mx: MotionValue<number>
  my: MotionValue<number>
  reduce: boolean
  onOpen: (p: Pin) => void
}) {
  const k = pin.depth * 7
  const x = useTransform(mx, (v) => v * k)
  const y = useTransform(my, (v) => v * k)
  const scale = 0.85 + pin.depth * 0.1
  return (
    <div className="absolute z-10" style={{ left: `${pin.x}%`, top: `${pin.y}%`, transform: 'translate(-50%, -50%)' }}>
      <motion.div style={{ x, y, scale }}>
        <motion.button
          type="button"
          onClick={() => onOpen(pin)}
          aria-label={`Abrir ${pin.label}`}
          className="flex min-h-[44px] min-w-[44px] flex-col items-center gap-1.5"
          initial={{ opacity: 0, scale: 0.4 }}
          animate={
            reduce
              ? { opacity: 1, scale: 1 }
              : { opacity: 1, scale: 1, y: [0, -9, 0], rotate: [-2, 2, -2] }
          }
          transition={
            reduce
              ? { duration: 0.01 }
              : {
                  opacity: { delay: 0.8 + index * 0.1, duration: 0.6 },
                  scale: { delay: 0.8 + index * 0.1, type: 'spring', stiffness: 200, damping: 14 },
                  y: { duration: 5 + (index % 4), repeat: Infinity, ease: 'easeInOut', delay: index * 0.35 },
                  rotate: { duration: 6 + (index % 3), repeat: Infinity, ease: 'easeInOut', delay: index * 0.2 },
                }
          }
          whileTap={{ scale: 0.92 }}
          whileHover={{ scale: 1.08 }}
        >
          <span
            className={`flex h-14 w-14 items-center justify-center rounded-full ring-2 ring-crema/30 shadow-[0_10px_24px_rgba(0,0,0,0.55),inset_0_2px_3px_rgba(255,255,255,0.25)] ${
              PIN_STYLES[index % PIN_STYLES.length]
            }`}
          >
            <PinIcon name={pin.icon} />
          </span>
          <span className="rounded-sm bg-carbon/75 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-crema backdrop-blur-sm">
            {pin.label}
          </span>
        </motion.button>
      </motion.div>
    </div>
  )
}

function PinField({ pins, preview }: { pins: Pin[]; preview: boolean }) {
  const reduce = useReducedMotion() ?? false
  const { role } = useAuth()
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const mx = useSpring(rawX, { stiffness: 60, damping: 20 })
  const my = useSpring(rawY, { stiffness: 60, damping: 20 })
  const [open, setOpen] = useState<Pin | null>(null)
  const [menu, setMenu] = useState(false)
  const close = useCallback(() => setOpen(null), [])

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce) return
    const r = e.currentTarget.getBoundingClientRect()
    rawX.set(((e.clientX - r.left) / r.width - 0.5) * 2)
    rawY.set(((e.clientY - r.top) / r.height - 0.5) * 2)
  }

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden" onPointerMove={onMove}>
      <div className="absolute inset-0 z-0 flex items-center justify-center pb-6">
        <Title reduce={reduce} />
      </div>

      {pins.map((p, i) => (
        <FloatingPin key={p.id} pin={p} index={i} mx={mx} my={my} reduce={reduce} onOpen={setOpen} />
      ))}

      {preview && (
        <p className="absolute inset-x-0 top-0 z-20 bg-bordo-2/90 px-4 py-2 pt-safe text-center font-mono text-[10px] uppercase tracking-widest text-crema">
          Vista previa · Supabase todavía no está conectado
        </p>
      )}

      <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-center gap-3 px-4 pb-safe pt-3">
        <motion.button
          type="button"
          onClick={() => setMenu(true)}
          className="rounded-full border border-crema/30 bg-carbon/80 px-6 py-3 font-mono text-xs uppercase tracking-[0.3em] text-crema backdrop-blur-sm"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.4 }}
          whileTap={{ scale: 0.96 }}
        >
          Secciones
        </motion.button>
        {role === 'admin' && (
          <Link
            to="/admin"
            className="rounded-full border border-ambar/60 bg-carbon/80 px-5 py-3 font-mono text-xs uppercase tracking-[0.3em] text-ambar backdrop-blur-sm"
          >
            Panel
          </Link>
        )}
      </div>

      <AnimatePresence>{open && <PinSheet key={open.id} pin={open} preview={preview} onClose={close} />}</AnimatePresence>
      <AnimatePresence>{menu && <SectionMenu onClose={() => setMenu(false)} />}</AnimatePresence>
    </div>
  )
}

function Gate({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion() ?? false
  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center gap-10 px-5 py-10">
      <div className="relative z-10 flex flex-col items-center gap-10">
        <Title reduce={reduce} />
        <div className="w-full">{children}</div>
      </div>
    </div>
  )
}

export default function Home() {
  const { configured, loading, session, role, roleError, signOut } = useAuth()
  const { pins, loading: cLoading, error, reload } = useContent()

  if (!configured) return <PinField pins={PREVIEW_PINS} preview />

  if (loading) {
    return (
      <Gate>
        <div className="flex justify-center">
          <Spinner />
        </div>
      </Gate>
    )
  }

  if (!session) {
    return (
      <Gate>
        <LoginForm />
      </Gate>
    )
  }

  if (!role) {
    return (
      <Gate>
        <div className="mx-auto max-w-sm space-y-4 text-center">
          {roleError ? (
            <ErrorBox message={`No se pudo verificar tu acceso: ${roleError}`} />
          ) : (
            <p className="font-serif text-base text-crema">
              Tu correo todavía no tiene acceso a este álbum. Pedile a la familia que te agregue.
            </p>
          )}
          <button
            type="button"
            onClick={() => void signOut()}
            className="rounded-md border border-crema/30 px-4 py-3 font-mono text-xs uppercase tracking-widest"
          >
            Salir
          </button>
        </div>
      </Gate>
    )
  }

  if (cLoading && pins.length === 0) {
    return (
      <Gate>
        <div className="flex justify-center">
          <Spinner label="Cargando recuerdos" />
        </div>
      </Gate>
    )
  }

  if (error) {
    return (
      <Gate>
        <div className="mx-auto max-w-sm">
          <ErrorBox message={error} onRetry={() => void reload()} />
        </div>
      </Gate>
    )
  }

  return <PinField pins={pins.filter((p) => p.visible)} preview={false} />
}
