import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/** true solo si las dos variables de entorno públicas están definidas. */
export const isConfigured = Boolean(url && anonKey)

/**
 * Cliente del navegador. Usa únicamente la clave pública (anon).
 * Si falta configuración queda en null: la app lo informa y NO simula almacenamiento.
 */
export const supabase: SupabaseClient | null = isConfigured
  ? createClient(url as string, anonKey as string, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null
