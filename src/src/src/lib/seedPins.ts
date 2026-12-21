import type { Pin } from './types'

/**
 * Pins de vista previa: se muestran SOLO cuando Supabase todavía no está configurado,
 * para poder ver el diseño. Usan únicamente datos confirmados (bandas, malabares, viajes,
 * secciones). No tienen contenido: no se simula ningún archivo.
 */
const mk = (
  i: number,
  label: string,
  icon: Pin['icon'],
  section: Pin['section'],
  x: number,
  y: number,
  depth: number,
): Pin => ({
  id: `preview-${i}`,
  label,
  icon,
  section,
  x,
  y,
  depth,
  visible: true,
  sort_order: i,
  created_at: '',
})

export const PREVIEW_PINS: Pin[] = [
  mk(0, 'Viejas Locas', 'vinilo', 'musica', 22, 26, 3),
  mk(1, 'Rupatrupa', 'casete', 'musica', 78, 24, 2),
  mk(2, 'Malabares', 'pelotas', 'malabares', 84, 58, 3),
  mk(3, 'Viajes', 'mochila', 'viajes', 16, 60, 2),
  mk(4, 'Familia', 'corazon', 'familia', 50, 76, 3),
  mk(5, 'Infancia', 'camara', 'infancia', 16, 42, 1),
  mk(6, 'Recuerdos', 'estrella', 'recuerdos', 50, 12, 1),
]
