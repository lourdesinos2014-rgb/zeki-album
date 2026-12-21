import type { MediaItem, MediaKind } from './types'

const IMG = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'heif', 'avif', 'bmp']
const VID = ['mp4', 'mov', 'm4v', 'webm', '3gp', 'mkv', 'avi']
const AUD = ['mp3', 'm4a', 'aac', 'wav', 'ogg', 'oga', 'opus', 'flac', 'amr', 'weba']

const MIME_BY_EXT: Record<string, string> = {
  opus: 'audio/ogg',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  m4a: 'audio/mp4',
  mp3: 'audio/mpeg',
  aac: 'audio/aac',
  wav: 'audio/wav',
  amr: 'audio/amr',
  mov: 'video/quicktime',
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  webm: 'video/webm',
  '3gp': 'video/3gpp',
}

export function extOf(name: string): string {
  const i = name.lastIndexOf('.')
  return i >= 0 ? name.slice(i + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : ''
}

export function detectKind(file: File): MediaKind | null {
  const ext = extOf(file.name)
  if (file.type.startsWith('image/') || IMG.includes(ext)) return 'photo'
  if (file.type.startsWith('video/') || VID.includes(ext)) return 'video'
  if (file.type.startsWith('audio/') || AUD.includes(ext)) return 'audio'
  return null
}

export function contentTypeFor(file: File): string {
  const ext = extOf(file.name)
  return MIME_BY_EXT[ext] ?? (file.type || 'application/octet-stream')
}

/** Redimensiona y recomprime una imagen en el navegador. El original no se toca. */
export async function resizeImage(
  file: File,
  maxSide: number,
  quality: number,
): Promise<{ blob: Blob; width: number; height: number }> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
    const width = Math.max(1, Math.round(img.naturalWidth * scale))
    const height = Math.max(1, Math.round(img.naturalHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('El navegador no puede procesar imágenes.')
    ctx.drawImage(img, 0, 0, width, height)
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('No se pudo generar la versión optimizada.'))),
        'image/jpeg',
        quality,
      ),
    )
    return { blob, width, height }
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function fmtTime(s: number): string {
  if (!Number.isFinite(s) || s < 0) return '0:00'
  const m = Math.floor(s / 60)
  const r = Math.floor(s % 60)
  return `${m}:${r.toString().padStart(2, '0')}`
}

export function mediaName(m: Pick<MediaItem, 'title' | 'original_name' | 'original_path'>): string {
  return m.title || m.original_name || m.original_path.split('/').pop() || 'Archivo'
}

export function fmtSize(bytes: number | null): string {
  if (!bytes) return ''
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
