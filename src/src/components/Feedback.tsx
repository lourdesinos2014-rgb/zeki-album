export function Spinner({ label = 'Cargando' }: { label?: string }) {
  return (
    <div
      role="status"
      className="flex items-center gap-3 font-mono text-xs uppercase tracking-widest text-crema-dim"
    >
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-ambar border-t-transparent" />
      {label}
    </div>
  )
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="rounded-md border border-rojo/60 bg-bordo-2/70 p-4 text-sm text-crema"
    >
      <p>{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded border border-crema/30 px-3 py-2 font-mono text-xs uppercase tracking-widest hover:border-ambar"
        >
          Reintentar
        </button>
      )}
    </div>
  )
}

export function EmptyNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-md border border-dashed border-crema/20 p-5 text-center font-serif text-sm italic text-crema-dim">
      {children}
    </p>
  )
}
