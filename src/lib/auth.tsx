import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, isConfigured } from './supabase'
import type { Role } from './types'

interface AuthState {
  configured: boolean
  loading: boolean
  session: Session | null
  email: string | null
  role: Role | null
  roleError: string | null
  signIn: (email: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
}

const Ctx = createContext<AuthState | null>(null)

/** Traduce los errores de Supabase Auth a mensajes en español. */
function signInErrorMessage(error: { code?: string; status?: number; name?: string }): string {
  if (error.code === 'invalid_credentials') return 'El correo o la contraseña son incorrectos.'
  if (error.code === 'email_not_confirmed') return 'El correo de esta cuenta todavía no está confirmado.'
  if (error.code === 'user_banned') return 'Esta cuenta está bloqueada.'
  if (error.code === 'email_provider_disabled') return 'El acceso con correo y contraseña está desactivado en Supabase.'
  if (error.status === 429) return 'Demasiados intentos. Esperá unos minutos y probá de nuevo.'
  if (error.name === 'AuthRetryableFetchError') return 'No se pudo conectar. Revisá tu conexión y probá de nuevo.'
  return 'No se pudo iniciar sesión. Probá de nuevo.'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [role, setRole] = useState<Role | null>(null)
  const [roleError, setRoleError] = useState<string | null>(null)
  const [roleFor, setRoleFor] = useState<string | null>(null)
  const [loading, setLoading] = useState<boolean>(isConfigured)

  useEffect(() => {
    if (!supabase) return
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      if (!data.session) setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      if (!s) {
        setRole(null)
        setRoleFor(null)
        setLoading(false)
      }
    })
    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const email = session?.user.email?.toLowerCase() ?? null

  useEffect(() => {
    if (!supabase || !email) return
    let active = true
    setLoading(true)
    supabase
      .from('members')
      .select('role')
      .eq('email', email)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          setRoleError(error.message)
          setRole(null)
        } else {
          setRoleError(null)
          setRole((data?.role as Role | undefined) ?? null)
        }
        setRoleFor(email)
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [email])

  const value = useMemo<AuthState>(
    () => ({
      configured: isConfigured,
      // Tras ingresar, se sigue cargando hasta conocer el rol (evita el aviso de "sin permisos").
      loading: loading || (email !== null && roleFor !== email),
      session,
      email,
      role,
      roleError,
      signIn: async (addr: string, password: string) => {
        if (!supabase) return 'Supabase todavía no está configurado.'
        const { error } = await supabase.auth.signInWithPassword({
          email: addr.trim().toLowerCase(),
          password,
        })
        return error ? signInErrorMessage(error) : null
      },
      signOut: async () => {
        if (supabase) await supabase.auth.signOut()
        setRole(null)
      },
    }),
    [loading, session, email, role, roleError, roleFor],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth(): AuthState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return v
}
