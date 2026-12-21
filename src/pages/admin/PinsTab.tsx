import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { useContent } from '../../lib/content'
import { db, nextOrder, swapOrder, useTask } from '../../lib/db'
import { mediaName, resizeImage } from '../../lib/media'
import { PIN_IMAGE_BUCKET, PIN_IMAGE_FOLDER } from '../../lib/pinImages'
import { removeObjects } from '../../lib/storage'
import { ICON_KEYS, SECTIONS, isSectionKey, type IconKey, type Pin, type PinItem } from '../../lib/types'
import PinFace from '../../components/PinFace'
import PinIcon from '../../components/PinIcon'
import { EmptyNote } from '../../components/Feedback'
import { Banner, Btn, Card, Field, inputCls, MoveButtons } from './ui'

const KIND = { photo: 'Foto', video: 'Video', audio: 'Audio' } as const

/** Achica la imagen en el navegador (también descarta datos EXIF) y la sube al bucket público "media". */
async function uploadPinImage(file: File): Promise<string> {
  let blob: Blob
  try {
    blob = (await resizeImage(file, 512, 0.85)).blob
  } catch {
    throw new Error('No se pudo leer la imagen (¿HEIC?). Exportala como JPG o probá otro navegador.')
  }
  const path = `${PIN_IMAGE_FOLDER}/${crypto.randomUUID()}.jpg`
  const { error } = await db()
    .storage.from(PIN_IMAGE_BUCKET)
    .upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false })
  if (error) throw error
  return path
}

/** Borrado de limpieza: si falla, no interrumpe la acción principal. */
async function discardPinImage(path: string | null | undefined) {
  if (!path) return
  try {
    await removeObjects(PIN_IMAGE_BUCKET, [path])
  } catch {
    /* queda un archivo sin usar en el bucket */
  }
}

function PositionPicker({
  x,
  y,
  onChange,
}: {
  x: number
  y: number
  onChange: (x: number, y: number) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const set = (e: PointerEvent<HTMLDivElement>) => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    const nx = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100))
    const ny = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100))
    onChange(Math.round(nx * 10) / 10, Math.round(ny * 10) / 10)
  }
  return (
    <div
      ref={ref}
      onPointerDown={set}
      onPointerMove={(e) => e.buttons === 1 && set(e)}
      role="application"
      aria-label="Tocá para ubicar el pin en la pantalla"
      className="relative mx-auto aspect-[9/16] w-40 touch-none rounded-lg border border-crema/25 bg-carbon"
    >
      <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center font-display text-4xl font-black text-crema/15">
        ZEKI
      </span>
      <span
        className="absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ambar ring-2 ring-crema"
        style={{ left: `${x}%`, top: `${y}%` }}
      />
    </div>
  )
}

function PinEditor({ pin, onDone }: { pin: Pin | null; onDone: () => void }) {
  const { pins, pinItems, media, links, notes, reload } = useContent()
  const { busy, error, run } = useTask()
  const [label, setLabel] = useState(pin?.label ?? '')
  const [icon, setIcon] = useState<IconKey>(pin?.icon ?? 'estrella')
  const [section, setSection] = useState<string>(pin?.section ?? '')
  const [x, setX] = useState(pin?.x ?? 50)
  const [y, setY] = useState(pin?.y ?? 50)
  const [depth, setDepth] = useState(pin?.depth ?? 2)
  const [visible, setVisible] = useState(pin?.visible ?? true)
  const [toAdd, setToAdd] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [fileUrl, setFileUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!file) return setFileUrl(null)
    const u = URL.createObjectURL(file)
    setFileUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [file])

  const items: PinItem[] = useMemo(
    () => (pin ? pinItems.filter((i) => i.pin_id === pin.id) : []),
    [pin, pinItems],
  )

  const nameOf = (it: PinItem) => {
    if (it.media_id) {
      const m = media.find((v) => v.id === it.media_id)
      return m ? `${KIND[m.kind]} · ${mediaName(m)}` : 'Archivo (no encontrado)'
    }
    if (it.link_id) {
      const l = links.find((v) => v.id === it.link_id)
      return l ? `Enlace · ${l.title || l.url}` : 'Enlace (no encontrado)'
    }
    const n = notes.find((v) => v.id === it.note_id)
    return n ? `Texto · ${n.title || n.body.slice(0, 40)}` : 'Texto (no encontrado)'
  }

  const save = () =>
    run(async () => {
      const payload = {
        label: label.trim(),
        icon,
        section: section && isSectionKey(section) ? section : null,
        x,
        y,
        depth,
        visible,
      }
      const uploaded = file ? await uploadPinImage(file) : null
      // image_path solo se envía si cambia, así el panel sigue andando sin la migración 0002.
      const data = uploaded ? { ...payload, image_path: uploaded } : removeImage ? { ...payload, image_path: null } : payload
      const { error: e } = pin
        ? await db().from('pins').update(data).eq('id', pin.id)
        : await db()
            .from('pins')
            .insert({ ...data, sort_order: nextOrder(pins) })
      if (e) {
        await discardPinImage(uploaded)
        if (e.message.includes('image_path'))
          throw new Error('Falta ejecutar supabase/migrations/0002_pin_images.sql en Supabase.')
        throw e
      }
      if (uploaded || removeImage) await discardPinImage(pin?.image_path)
      await reload()
      onDone()
    })

  const addItem = () =>
    run(async () => {
      if (!pin || !toAdd) return
      const [type, id] = toAdd.split(':')
      const col = type === 'm' ? 'media_id' : type === 'l' ? 'link_id' : 'note_id'
      const { error: e } = await db()
        .from('pin_items')
        .insert({ pin_id: pin.id, [col]: id, sort_order: nextOrder(items) })
      if (e) throw e
      setToAdd('')
      await reload()
    })

  return (
    <Card>
      <h3 className="font-display text-2xl font-extrabold uppercase">{pin ? 'Editar pin' : 'Nuevo pin'}</h3>
      <Field label="Nombre visible">
        <input className={inputCls} value={label} onChange={(e) => setLabel(e.target.value)} />
      </Field>

      <fieldset>
        <legend className="mb-1 font-mono text-[11px] uppercase tracking-widest text-crema-dim">Ícono (si no hay imagen)</legend>
        <div className="grid grid-cols-5 gap-2">
          {ICON_KEYS.map((i) => (
            <button
              key={i.key}
              type="button"
              aria-label={i.label}
              aria-pressed={icon === i.key}
              onClick={() => setIcon(i.key)}
              className={`flex h-12 items-center justify-center rounded-md border ${
                icon === i.key ? 'border-ambar bg-bordo text-crema' : 'border-crema/20 text-crema-dim'
              }`}
            >
              <PinIcon name={i.key} size={22} />
            </button>
          ))}
        </div>
      </fieldset>

      <Field label="Imagen del pin (opcional)" hint="La puede ver cualquiera que abra el álbum. Se recorta en círculo: mejor si es cuadrada. Se guarda como JPG.">
        <input
          type="file"
          accept="image/*,.heic"
          className={inputCls}
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null)
            setRemoveImage(false)
          }}
        />
      </Field>
      <div className="flex items-center gap-3">
        <span className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-bordo text-crema">
          {fileUrl ? (
            <img src={fileUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <PinFace pin={{ label, icon, image_path: removeImage ? null : pin?.image_path }} size={22} />
          )}
        </span>
        {pin?.image_path && !file && (
          <Btn variant="ghost" disabled={busy} onClick={() => setRemoveImage((v) => !v)}>
            {removeImage ? 'Conservar imagen' : 'Quitar imagen'}
          </Btn>
        )}
      </div>

      <Field label="Sección que abre (opcional)">
        <select className={inputCls} value={section} onChange={(e) => setSection(e.target.value)}>
          <option value="">Ninguna</option>
          {SECTIONS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.title}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Posición" hint="Tocá o arrastrá dentro del recuadro (simula la pantalla del celular).">
        <PositionPicker x={x} y={y} onChange={(nx, ny) => { setX(nx); setY(ny) }} />
      </Field>

      <Field label="Profundidad" hint="1 = al fondo (más chico), 3 = al frente (más grande y con más movimiento).">
        <select className={inputCls} value={depth} onChange={(e) => setDepth(Number(e.target.value))}>
          <option value={1}>1 · fondo</option>
          <option value={2}>2 · medio</option>
          <option value={3}>3 · frente</option>
        </select>
      </Field>

      <label className="flex min-h-[44px] items-center gap-3 text-sm">
        <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} className="h-5 w-5 accent-[#d98e2b]" />
        Visible en la pantalla principal
      </label>

      <div className="flex gap-2">
        <Btn disabled={busy || !label.trim()} onClick={() => void save()}>
          {busy ? 'Guardando…' : 'Guardar pin'}
        </Btn>
        <Btn variant="ghost" onClick={onDone}>
          {pin ? 'Cerrar' : 'Cancelar'}
        </Btn>
      </div>
      {error && <Banner kind="error">{error}</Banner>}

      {pin && (
        <div className="space-y-3 border-t border-crema/10 pt-4">
          <h4 className="font-mono text-xs uppercase tracking-widest text-ambar">Qué se abre al tocar este pin</h4>
          {items.length === 0 ? (
            <EmptyNote>Todavía no tiene contenido asociado.</EmptyNote>
          ) : (
            <ul className="space-y-2">
              {items.map((it, i) => (
                <li key={it.id} className="space-y-2 rounded-md border border-crema/15 bg-carbon p-3">
                  <p className="truncate text-sm">{nameOf(it)}</p>
                  <div className="flex gap-2">
                    <MoveButtons
                      disabled={busy}
                      onUp={i > 0 ? () => void run(async () => { await swapOrder('pin_items', it, items[i - 1]); await reload() }) : undefined}
                      onDown={i < items.length - 1 ? () => void run(async () => { await swapOrder('pin_items', it, items[i + 1]); await reload() }) : undefined}
                    />
                    <Btn
                      variant="danger"
                      disabled={busy}
                      onClick={() =>
                        void run(async () => {
                          const { error: e } = await db().from('pin_items').delete().eq('id', it.id)
                          if (e) throw e
                          await reload()
                        })
                      }
                    >
                      Quitar
                    </Btn>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Field label="Agregar contenido">
            <select className={inputCls} value={toAdd} onChange={(e) => setToAdd(e.target.value)}>
              <option value="">Elegir…</option>
              {media.length > 0 && (
                <optgroup label="Archivos">
                  {media.map((m) => (
                    <option key={m.id} value={`m:${m.id}`}>
                      {KIND[m.kind]} · {mediaName(m)}
                    </option>
                  ))}
                </optgroup>
              )}
              {links.length > 0 && (
                <optgroup label="Canciones y enlaces">
                  {links.map((l) => (
                    <option key={l.id} value={`l:${l.id}`}>
                      {l.title || l.url}
                    </option>
                  ))}
                </optgroup>
              )}
              {notes.length > 0 && (
                <optgroup label="Textos">
                  {notes.map((n) => (
                    <option key={n.id} value={`n:${n.id}`}>
                      {n.title || n.body.slice(0, 40)}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </Field>
          <Btn disabled={busy || !toAdd} onClick={() => void addItem()}>
            Asociar al pin
          </Btn>
        </div>
      )}
    </Card>
  )
}

export default function PinsTab() {
  const { pins, pinItems, reload } = useContent()
  const { busy, error, run } = useTask()
  const [editing, setEditing] = useState<Pin | 'new' | null>(null)

  if (editing) {
    return (
      <PinEditor
        key={editing === 'new' ? 'new' : editing.id}
        pin={editing === 'new' ? null : (pins.find((p) => p.id === editing.id) ?? editing)}
        onDone={() => setEditing(null)}
      />
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="font-display text-2xl font-extrabold uppercase">Pins interactivos</h2>
        <p className="text-sm text-crema-dim">
          Son los elementos flotantes de la pantalla principal. Cada uno abre las fotos, videos, audios, canciones o
          textos que le asocies.
        </p>
        <Btn onClick={() => setEditing('new')}>Nuevo pin</Btn>
        {error && <Banner kind="error">{error}</Banner>}
      </Card>
      {pins.length === 0 ? (
        <EmptyNote>
          No hay pins. Creá uno, o ejecutá supabase/seed.sql para cargar los pins iniciales (bandas, malabares, viajes y
          secciones).
        </EmptyNote>
      ) : (
        <ul className="space-y-3">
          {pins.map((p, i) => (
            <li key={p.id} className="space-y-3 rounded-md border border-crema/15 bg-carbon-2 p-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-bordo text-crema">
                  <PinFace pin={p} size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base">{p.label}</p>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-crema-dim">
                    {pinItems.filter((it) => it.pin_id === p.id).length} elementos · {p.visible ? 'visible' : 'oculto'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <MoveButtons
                  disabled={busy}
                  onUp={i > 0 ? () => void run(async () => { await swapOrder('pins', p, pins[i - 1]); await reload() }) : undefined}
                  onDown={i < pins.length - 1 ? () => void run(async () => { await swapOrder('pins', p, pins[i + 1]); await reload() }) : undefined}
                />
                <Btn variant="ghost" onClick={() => setEditing(p)}>
                  Editar
                </Btn>
                <Btn
                  variant="danger"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      if (!window.confirm(`¿Eliminar el pin “${p.label}”? Los archivos no se borran.`)) return
                      const { error: e } = await db().from('pins').delete().eq('id', p.id)
                      if (e) throw e
                      await discardPinImage(p.image_path)
                      await reload()
                    })
                  }
                >
                  Eliminar
                </Btn>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
