import { useState } from 'react'
import { PIN_IMAGE_BUCKET, publicPinImage } from '../lib/pinImages'
import { useFileUrl } from '../lib/storage'
import type { Pin } from '../lib/types'
import PinIcon from './PinIcon'

/**
 * Contenido del círculo de un pin. Prioridad:
 * 1) imagen subida desde el panel (Supabase Storage), 2) imagen de public/pins/, 3) ícono SVG.
 * El SVG queda visible hasta que la imagen carga, así nunca se ve una imagen rota.
 * El contenedor define el tamaño, el fondo y el borde.
 */
export default function PinFace({
  pin,
  size,
}: {
  pin: Pick<Pin, 'label' | 'icon' | 'image_path'>
  size?: number
}) {
  const { url, error } = useFileUrl(PIN_IMAGE_BUCKET, pin.image_path)
  const [loaded, setLoaded] = useState<string | null>(null)
  const [failed, setFailed] = useState<string[]>([])

  const fallback = publicPinImage(pin)
  const uploadedOk = url && !failed.includes(url)
  const uploadedBroken = error || (url !== null && failed.includes(url))

  let image: { src: string; fit: 'contain' | 'cover' } | null = null
  if (pin.image_path && uploadedOk) image = { src: url, fit: 'cover' }
  else if ((!pin.image_path || uploadedBroken) && fallback && !failed.includes(fallback.src)) image = fallback

  const visible = image !== null && loaded === image.src

  return (
    <span className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full">
      {!visible && <PinIcon name={pin.icon} size={size} />}
      {image && (
        <img
          key={image.src}
          src={image.src}
          alt=""
          draggable={false}
          decoding="async"
          onLoad={() => setLoaded(image.src)}
          onError={() => setFailed((f) => [...f, image.src])}
          className={`absolute inset-0 h-full w-full ${image.fit === 'contain' ? 'object-contain p-1.5' : 'object-cover'} ${
            visible ? '' : 'opacity-0'
          }`}
        />
      )}
    </span>
  )
}
