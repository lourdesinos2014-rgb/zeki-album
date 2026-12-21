import type { Pin } from './types'

/**
 * Imágenes PÚBLICAS de los pins (public/pins/). Cualquiera puede verlas sin iniciar sesión:
 * solo logos e imágenes NO personales con permiso de uso.
 * Las fotos de Zeki o de la familia se suben desde /admin > Pins (Storage privado).
 *
 * La asignación es por nombre del pin (sin importar mayúsculas ni tildes). Si se renombra
 * un pin, o el archivo no existe, se muestra el ícono SVG.
 */
export interface PublicPinImage {
  src: string
  /** contain: logos (se ven enteros) · cover: fotos (llenan el círculo) */
  fit: 'contain' | 'cover'
}

export const PUBLIC_PIN_IMAGES: Record<string, PublicPinImage> = {
  'viejas locas': { src: '/pins/viejas-locas.png', fit: 'contain' },
  rupatrupa: { src: '/pins/rupatrupa.png', fit: 'contain' },
  malabares: { src: '/pins/malabares.webp', fit: 'cover' },
  viajes: { src: '/pins/viajes.webp', fit: 'cover' },
  familia: { src: '/pins/familia.webp', fit: 'cover' },
  infancia: { src: '/pins/infancia.webp', fit: 'cover' },
  recuerdos: { src: '/pins/recuerdos.webp', fit: 'cover' },
}

const normalize = (label: string) =>
  label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase()

export function publicPinImage(pin: Pick<Pin, 'label'>): PublicPinImage | null {
  const key = normalize(pin.label)
  return Object.prototype.hasOwnProperty.call(PUBLIC_PIN_IMAGES, key) ? PUBLIC_PIN_IMAGES[key] : null
}

/** Carpeta dentro del bucket privado "media" para las imágenes de pins. */
export const PIN_IMAGE_BUCKET = 'media'
export const PIN_IMAGE_FOLDER = 'pins'
