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
  signIn: (email: string) => Promise<string | null>
  signOut: () => Promise<void>
}

const Ctx = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [role, setRole] = useState<Role | null>(null)
  const [roleError, setRoleError] = useState<string | null>(null)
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
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [email])

  const value = useMemo<AuthState>(
    () => ({
      configured: isConfigured,
      loading,
      session,
      email,
      role,
      roleError,
      signIn: async (addr: string) => {
        if (!supabase) return 'Supabase todavía no está configurado.'
        const { error } = await supabase.auth.signInWithOtp({
          email: addr.trim().toLowerCase(),
          options: { emailRedirectTo: window.location.origin },
        })
        return error ? error.message : null
      },
      signOut: async () => {
        if (supabase) await supabase.auth.signOut()
        setRole(null)
      },
    }),
    [loading, session, email, role, roleError],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth(): AuthState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return v
}
