import { useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'

/** Ingreso de administradores. Solo se usa en /admin: el álbum no requiere cuenta. */
export default function LoginForm() {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [state, setState] = useState<'idle' | 'sending' | 'error'>('idle')
  const [msg, setMsg] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setState('sending')
    const err = await signIn(email, password)
    if (err) {
      setState('error')
      setMsg(err)
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto w-full max-w-sm space-y-3">
      <p className="text-center font-serif text-sm italic text-crema-dim">
        Ingresá con el correo y la contraseña de administrador.
      </p>
      <label className="block">
        <span className="sr-only">Correo electrónico</span>
        <input
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@correo.com"
          className="w-full rounded-md border border-crema/25 bg-carbon/80 px-4 py-3 text-base text-crema placeholder:text-crema/40 focus:border-ambar focus:outline-none"
        />
      </label>
      <div className="relative">
        <label className="block">
          <span className="sr-only">Contraseña</span>
          <input
            type={showPassword ? 'text' : 'password'}
            required
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Contraseña"
            className="w-full rounded-md border border-crema/25 bg-carbon/80 py-3 pl-4 pr-24 text-base text-crema placeholder:text-crema/40 focus:border-ambar focus:outline-none"
          />
        </label>
        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          className="absolute inset-y-0 right-0 px-4 font-mono text-[11px] uppercase tracking-widest text-ambar"
        >
          {showPassword ? 'Ocultar' : 'Mostrar'}
        </button>
      </div>
      <button
        type="submit"
        disabled={state === 'sending'}
        className="w-full rounded-md bg-ambar px-4 py-3 font-mono text-sm font-medium uppercase tracking-widest text-carbon disabled:opacity-60"
      >
        {state === 'sending' ? 'Ingresando…' : 'Ingresar'}
      </button>
      {state === 'error' && (
        <p role="alert" className="text-center text-sm text-rojo">
          {msg}
        </p>
      )}
    </form>
  )
}
