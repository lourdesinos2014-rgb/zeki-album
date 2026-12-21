export type Role = 'admin' | 'family'

export type SectionKey = 'infancia' | 'familia' | 'viajes' | 'musica' | 'malabares' | 'recuerdos'

export const SECTIONS: { key: SectionKey; title: string; short: string }[] = [
  { key: 'infancia', title: 'Infancia y crecimiento', short: 'Infancia' },
  { key: 'familia', title: 'Familia y personas importantes', short: 'Familia' },
  { key: 'viajes', title: 'Viajes y mochila', short: 'Viajes' },
  { key: 'musica', title: 'Música y bandas', short: 'Música' },
  { key: 'malabares', title: 'Malabares y videos', short: 'Malabares' },
  { key: 'recuerdos', title: 'Recuerdos y mensajes', short: 'Recuerdos' },
]

export const sectionTitle = (k: SectionKey | null | undefined) =>
  SECTIONS.find((s) => s.key === k)?.title ?? ''

export const isSectionKey = (v: string): v is SectionKey => SECTIONS.some((s) => s.key === v)

export type IconKey =
  | 'nota'
  | 'mochila'
  | 'brujula'
  | 'pelotas'
  | 'camara'
  | 'vinilo'
  | 'casete'
  | 'montana'
  | 'corazon'
  | 'estrella'

export const ICON_KEYS: { key: IconKey; label: string }[] = [
  { key: 'nota', label: 'Nota musical' },
  { key: 'vinilo', label: 'Vinilo' },
  { key: 'casete', label: 'Casete' },
  { key: 'mochila', label: 'Mochila' },
  { key: 'brujula', label: 'Brújula' },
  { key: 'montana', label: 'Montaña' },
  { key: 'pelotas', label: 'Malabares' },
  { key: 'camara', label: 'Cámara' },
  { key: 'corazon', label: 'Corazón' },
  { key: 'estrella', label: 'Estrella' },
]

export type MediaKind = 'photo' | 'video' | 'audio'

export interface Album {
  id: string
  section: SectionKey
  title: string
  description: string | null
  sort_order: number
  created_at: string
}

export interface MediaItem {
  id: string
  kind: MediaKind
  album_id: string | null
  title: string | null
  description: string | null
  date_label: string | null
  original_name: string | null
  original_path: string
  view_bucket: 'media' | 'originals'
  view_path: string
  thumb_path: string | null
  mime: string | null
  size_bytes: number | null
  width: number | null
  height: number | null
  sort_order: number
  created_at: string
}

export interface LinkItem {
  id: string
  provider: 'spotify' | 'youtube' | 'other'
  url: string
  title: string | null
  description: string | null
  album_id: string | null
  sort_order: number
  created_at: string
}

export interface NoteItem {
  id: string
  section: SectionKey
  author: string | null
  title: string | null
  body: string
  sort_order: number
  created_at: string
}

export interface Pin {
  id: string
  label: string
  icon: IconKey
  /** Imagen privada en el bucket "media" (migración 0002). */
  image_path?: string | null
  section: SectionKey | null
  x: number
  y: number
  depth: number
  visible: boolean
  sort_order: number
  created_at: string
}

export interface PinItem {
  id: string
  pin_id: string
  media_id: string | null
  link_id: string | null
  note_id: string | null
  sort_order: number
  created_at: string
}

export type ResolvedItem =
  | { kind: 'media'; pinItemId: string; media: MediaItem }
  | { kind: 'link'; pinItemId: string; link: LinkItem }
  | { kind: 'note'; pinItemId: string; note: NoteItem }
