import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const TTL_SECONDS = 3600
const cache = new Map<string, { url: string; expires: number }>()

/** Buckets de lectura pública (migración 0003). El resto es privado. */
const PUBLIC_BUCKETS = new Set(['media'])

/** URL fija de un archivo de un bucket público. */
export function publicUrl(bucket: string, path: string): string | null {
  if (!supabase) return null
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
}

/** URL firmada y temporal para un archivo de un bucket privado. */
export async function signedUrl(bucket: string, path: string): Promise<string | null> {
  if (!supabase) return null
  const key = `${bucket}/${path}`
  const now = Date.now()
  const hit = cache.get(key)
  if (hit && hit.expires > now) return hit.url
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, TTL_SECONDS)
  if (error || !data) return null
  cache.set(key, { url: data.signedUrl, expires: now + (TTL_SECONDS - 300) * 1000 })
  return data.signedUrl
}

/** URL para mostrar un archivo: pública en "media", firmada en los buckets privados. */
export async function fileUrl(bucket: string, path: string): Promise<string | null> {
  return PUBLIC_BUCKETS.has(bucket) ? publicUrl(bucket, path) : signedUrl(bucket, path)
}

export function useFileUrl(bucket?: string | null, path?: string | null) {
  const [url, setUrl] = useState<string | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let on = true
    setUrl(null)
    setError(false)
    if (!bucket || !path) return
    fileUrl(bucket, path).then((u) => {
      if (!on) return
      if (u) setUrl(u)
      else setError(true)
    })
    return () => {
      on = false
    }
  }, [bucket, path])

  return { url, error }
}

export async function removeObjects(bucket: string, paths: string[]) {
  if (!supabase || paths.length === 0) return
  const { error } = await supabase.storage.from(bucket).remove(paths)
  if (error) throw error
}
