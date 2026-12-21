import type { ButtonHTMLAttributes, ReactNode } from 'react'

export const inputCls =
  'w-full rounded-md border border-crema/20 bg-carbon px-3 py-2.5 text-base text-crema placeholder:text-crema/40 focus:border-ambar focus:outline-none'

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block space-y-1">
      <span className="font-mono text-[11px] uppercase tracking-widest text-crema-dim">{label}</span>
      {children}
      {hint && <span className="block text-xs text-crema/50">{hint}</span>}
    </label>
  )
}

export function Btn({
  variant = 'primary',
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' }) {
  const styles = {
    primary: 'bg-ambar text-carbon',
    ghost: 'border border-crema/30 text-crema',
    danger: 'border border-rojo text-rojo',
  }[variant]
  return (
    <button
      type="button"
      {...rest}
      className={`min-h-[44px] rounded-md px-4 py-2 font-mono text-xs font-medium uppercase tracking-widest disabled:opacity-50 ${styles} ${className}`}
    />
  )
}

export function Card({ children }: { children: ReactNode }) {
  return <div className="space-y-3 rounded-md border border-crema/15 bg-carbon-2 p-4">{children}</div>
}

export function Banner({ kind, children }: { kind: 'error' | 'ok'; children: ReactNode }) {
  return (
    <p
      role={kind === 'error' ? 'alert' : 'status'}
      className={`rounded-md border p-3 text-sm ${
        kind === 'error' ? 'border-rojo/60 bg-bordo-2/70' : 'border-ambar/50 bg-carbon-3'
      }`}
    >
      {children}
    </p>
  )
}

export function MoveButtons({
  onUp,
  onDown,
  disabled,
}: {
  onUp?: () => void
  onDown?: () => void
  disabled?: boolean
}) {
  return (
    <span className="flex gap-1">
      <Btn variant="ghost" aria-label="Subir" disabled={disabled || !onUp} onClick={onUp} className="!px-3">
        ↑
      </Btn>
      <Btn variant="ghost" aria-label="Bajar" disabled={disabled || !onDown} onClick={onDown} className="!px-3">
        ↓
      </Btn>
    </span>
  )
}
