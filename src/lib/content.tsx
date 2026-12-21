import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { supabase } from './supabase'
import { useAuth } from './auth'
import type { Album, LinkItem, MediaItem, NoteItem, Pin, PinItem, ResolvedItem } from './types'

interface ContentState {
  loading: boolean
  error: string | null
  albums: Album[]
  media: MediaItem[]
  links: LinkItem[]
  notes: NoteItem[]
  pins: Pin[]
  pinItems: PinItem[]
  itemsForPin: (pinId: string) => ResolvedItem[]
  reload: () => Promise<void>
}

const empty: ContentState = {
  loading: false,
  error: null,
  albums: [],
  media: [],
  links: [],
  notes: [],
  pins: [],
  pinItems: [],
  itemsForPin: () => [],
  reload: async () => {},
}

const Ctx = createContext<ContentState>(empty)

const byOrder = <T extends { sort_order: number; created_at: string }>(a: T, b: T) =>
  a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at)

export function ContentProvider({ children }: { children: ReactNode }) {
  const { role } = useAuth()
  // Empieza en true para no mostrar "sin recuerdos" antes de la primera consulta.
  const [loading, setLoading] = useState(Boolean(supabase))
  const [error, setError] = useState<string | null>(null)
  const [albums, setAlbums] = useState<Album[]>([])
  const [media, setMedia] = useState<MediaItem[]>([])
  const [links, setLinks] = useState<LinkItem[]>([])
  const [notes, setNotes] = useState<NoteItem[]>([])
  const [pins, setPins] = useState<Pin[]>([])
  const [pinItems, setPinItems] = useState<PinItem[]>([])

  const reload = useCallback(async () => {
    if (!supabase) return
    setLoading(true)
    setError(null)
    try {
      const [a, m, l, n, p, pi] = await Promise.all([
        supabase.from('albums').select('*'),
        supabase.from('media').select('*'),
        supabase.from('links').select('*'),
        supabase.from('notes').select('*'),
        supabase.from('pins').select('*'),
        supabase.from('pin_items').select('*'),
      ])
      const failed = [a, m, l, n, p, pi].find((r) => r.error)
      if (failed?.error) throw new Error(failed.error.message)
      setAlbums(((a.data ?? []) as Album[]).sort(byOrder))
      setMedia(((m.data ?? []) as MediaItem[]).sort(byOrder))
      setLinks(((l.data ?? []) as LinkItem[]).sort(byOrder))
      setNotes(((n.data ?? []) as NoteItem[]).sort(byOrder))
      setPins(
        ((p.data ?? []) as Pin[])
          .map((x) => ({ ...x, x: Number(x.x), y: Number(x.y), depth: Number(x.depth) }))
          .sort(byOrder),
      )
      setPinItems(((pi.data ?? []) as PinItem[]).sort(byOrder))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar el contenido.')
    } finally {
      setLoading(false)
    }
  }, [])

  // El contenido es público: se carga sin sesión. Se vuelve a pedir si cambia el rol (ingreso al panel).
  useEffect(() => {
    void reload()
  }, [role, reload])

  const itemsForPin = useCallback(
    (pinId: string): ResolvedItem[] => {
      const out: ResolvedItem[] = []
      for (const it of pinItems.filter((x) => x.pin_id === pinId)) {
        if (it.media_id) {
          const media_ = media.find((m) => m.id === it.media_id)
          if (media_) out.push({ kind: 'media', pinItemId: it.id, media: media_ })
        } else if (it.link_id) {
          const link = links.find((m) => m.id === it.link_id)
          if (link) out.push({ kind: 'link', pinItemId: it.id, link })
        } else if (it.note_id) {
          const note = notes.find((m) => m.id === it.note_id)
          if (note) out.push({ kind: 'note', pinItemId: it.id, note })
        }
      }
      return out
    },
    [pinItems, media, links, notes],
  )

  const value = useMemo<ContentState>(
    () => ({ loading, error, albums, media, links, notes, pins, pinItems, itemsForPin, reload }),
    [loading, error, albums, media, links, notes, pins, pinItems, itemsForPin, reload],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useContent(): ContentState {
  return useContext(Ctx)
}
