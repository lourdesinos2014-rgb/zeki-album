import { useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'

/** Ingreso de administradores. Solo se usa en /admin: el álbum no requiere cuenta. */
export default function LoginForm() {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [msg, setMsg] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setState('sending')
    const err = await signIn(email)
    if (err) {
      setState('error')
      setMsg(err)
    } else {
      setState('sent')
    }
  }

  if (state === 'sent') {
    return (
      <p role="status" className="mx-auto max-w-sm text-center font-serif text-base text-crema">
        Te enviamos un enlace de acceso a <strong className="text-ambar">{email}</strong>. Abrilo desde este mismo
        dispositivo.
      </p>
    )
  }

  return (
    <form onSubmit={submit} className="mx-auto w-full max-w-sm space-y-3">
      <p className="text-center font-serif text-sm italic text-crema-dim">
        Ingresá con el correo de administrador.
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
      <button
        type="submit"
        disabled={state === 'sending'}
        className="w-full rounded-md bg-ambar px-4 py-3 font-mono text-sm font-medium uppercase tracking-widest text-carbon disabled:opacity-60"
      >
        {state === 'sending' ? 'Enviando…' : 'Recibir enlace de acceso'}
      </button>
      {state === 'error' && (
        <p role="alert" className="text-center text-sm text-rojo">
          {msg}
        </p>
      )}
    </form>
  )
}
