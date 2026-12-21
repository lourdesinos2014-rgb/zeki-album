import { useState } from 'react'
import { supabase } from './supabase'
import type { SupabaseClient } from '@supabase/supabase-js'

export function db(): SupabaseClient {
  if (!supabase) throw new Error('Supabase todavía no está configurado.')
  return supabase
}

export const nextOrder = (list: { sort_order: number }[]) =>
  list.length ? Math.max(...list.map((i) => i.sort_order)) + 1 : 0

type Ordered = { id: string; sort_order: number }

/** Intercambia el orden de dos filas contiguas. */
export async function swapOrder(table: string, a: Ordered, b: Ordered) {
  const c = db()
  const r1 = await c.from(table).update({ sort_order: b.sort_order }).eq('id', a.id)
  if (r1.error) throw r1.error
  const r2 = await c.from(table).update({ sort_order: a.sort_order }).eq('id', b.id)
  if (r2.error) throw r2.error
}

export function errMsg(e: unknown): string {
  if (e instanceof Error) return e.message
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message)
  return 'Ocurrió un error inesperado.'
}

/** Ejecuta una acción mostrando estado "ocupado" y error. */
export function useTask() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await fn()
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run, setError }
}
