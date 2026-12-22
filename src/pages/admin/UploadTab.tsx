import { useState } from 'react'
import { useContent } from '../../lib/content'
import { db, errMsg, nextOrder } from '../../lib/db'
import { contentTypeFor, detectKind, extOf, fmtSize, resizeImage } from '../../lib/media'
import { removeObjects } from '../../lib/storage'
import { SECTIONS } from '../../lib/types'
import { Banner, Btn, Card, Field, inputCls } from './ui'

type Status = 'queued' | 'working' | 'done' | 'error'
interface Job {
  file: File
  status: Status
  message?: string
}

export default function UploadTab() {
  const { albums, media, reload } = useContent()
  const [albumId, setAlbumId] = useState('')
  const [dateLabel, setDateLabel] = useState('')
  const [jobs, setJobs] = useState<Job[]>([])
  const [running, setRunning] = useState(false)

  const setJob = (i: number, patch: Partial<Job>) =>
    setJobs((prev) => prev.map((j, idx) => (idx === i ? { ...j, ...patch } : j)))

  const onPick = (files: FileList | null) => {
    if (!files) return
    setJobs(Array.from(files).map((file) => ({ file, status: 'queued' as Status })))
  }

  const uploadOne = async (file: File, order: number) => {
    const c = db()
    const kind = detectKind(file)
    if (!kind) throw new Error('Tipo de archivo no reconocido.')
    const id = crypto.randomUUID()
    const ext = extOf(file.name) || 'bin'
    const originalPath = `${kind}/${id}.${ext}`
    const uploaded: { bucket: string; path: string }[] = []

    try {
      // 1) Original intacto, siempre.
      const up = await c.storage
        .from('originals')
        .upload(originalPath, file, { contentType: contentTypeFor(file), cacheControl: '3600', upsert: false })
      if (up.error) throw up.error
      uploaded.push({ bucket: 'originals', path: originalPath })

      let viewBucket: 'media' | 'originals' = 'originals'
      let viewPath = originalPath
      let thumbPath: string | null = null
      let width: number | null = null
      let height: number | null = null

      // 2) Fotos: versión optimizada + miniatura (el original no se modifica).
      if (kind === 'photo') {
        type Resized = Awaited<ReturnType<typeof resizeImage>>
        let big: Resized
        let thumb: Resized
        try {
          big = await resizeImage(file, 1920, 0.82)
          thumb = await resizeImage(file, 480, 0.75)
        } catch {
          throw new Error(
            'No se pudo leer la imagen en este navegador (¿HEIC?). Exportala como JPG o probá desde Safari/Chrome.',
          )
        }
        viewBucket = 'media'
        viewPath = `photo/${id}.jpg`
        thumbPath = `photo/${id}_thumb.jpg`
        width = big.width
        height = big.height
        const u1 = await c.storage
          .from('media')
          .upload(viewPath, big.blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false })
        if (u1.error) throw u1.error
        uploaded.push({ bucket: 'media', path: viewPath })
        const u2 = await c.storage
          .from('media')
          .upload(thumbPath, thumb.blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false })
        if (u2.error) throw u2.error
        uploaded.push({ bucket: 'media', path: thumbPath })
      }

      const ins = await c.from('media').insert({
        id,
        kind,
        album_id: albumId || null,
        date_label: dateLabel.trim() || null,
        original_name: file.name,
        original_path: originalPath,
        view_bucket: viewBucket,
        view_path: viewPath,
        thumb_path: thumbPath,
        mime: contentTypeFor(file),
        size_bytes: file.size,
        width,
        height,
        sort_order: order,
      })
      if (ins.error) throw ins.error
    } catch (e) {
      // Si algo falló, no dejamos archivos huérfanos.
      for (const u of uploaded) {
        try {
          await removeObjects(u.bucket, [u.path])
        } catch {
          /* ignorar */
        }
      }
      throw e
    }
  }

  const start = async () => {
    setRunning(true)
    let order = nextOrder(media)
    for (let i = 0; i < jobs.length; i++) {
      if (jobs[i].status === 'done') continue
      setJob(i, { status: 'working', message: undefined })
      try {
        await uploadOne(jobs[i].file, order++)
        setJob(i, { status: 'done' })
      } catch (e) {
        setJob(i, { status: 'error', message: errMsg(e) })
      }
    }
    setRunning(false)
    await reload()
  }

  const pending = jobs.filter((j) => j.status !== 'done').length
  const noAlbums = albums.length === 0

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="font-display text-2xl font-extrabold uppercase">Subir archivos</h2>
        <p className="text-sm text-crema-dim">
          Fotos, videos (con audio) y audios. El original se guarda sin tocar; de las fotos se generan además una
          versión optimizada y una miniatura.
        </p>
        <Field label="Álbum (opcional)">
          <select className={inputCls} value={albumId} onChange={(e) => setAlbumId(e.target.value)}>
            <option value="">Sin álbum (solo para usar en pins)</option>
            {SECTIONS.map((s) => {
              const list = albums.filter((a) => a.section === s.key)
              if (!list.length) return null
              return (
                <optgroup key={s.key} label={s.title}>
                  {list.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title}
                    </option>
                  ))}
                </optgroup>
              )
            })}
          </select>
        </Field>
        {noAlbums && (
          <p className="text-xs text-crema-dim">
            Todavía no hay álbumes. Creá uno en la pestaña “Álbumes” para que los archivos aparezcan en una sección.
          </p>
        )}
        <Field label="Fecha (opcional)" hint="Texto libre. Se aplica a todos los archivos de esta tanda; después se edita por archivo.">
          <input
            className={inputCls}
            value={dateLabel}
            onChange={(e) => setDateLabel(e.target.value)}
            placeholder="Ej: 2012, o 12/03/2015, o dejar vacío"
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          {/* El input nativo cubre el botón: el toque abre el selector directamente (necesario en iPhone). */}
          <label
            className={`relative inline-flex min-h-[44px] items-center justify-center overflow-hidden rounded-md border border-crema/30 px-4 py-2 font-mono text-xs font-medium uppercase tracking-widest text-crema focus-within:border-ambar ${
              running ? 'opacity-50' : ''
            }`}
          >
            <span aria-hidden="true">Elegir archivos</span>
            <input
              type="file"
              multiple
              accept="image/*,video/*,audio/*,.heic,.mp3,.m4a,.opus,audio/mpeg,audio/mp3,audio/mp4,audio/x-m4a,audio/ogg,audio/opus"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
              disabled={running}
              onChange={(e) => {
                onPick(e.target.files)
                e.target.value = '' // permite volver a elegir el mismo archivo
              }}
              aria-label="Elegir archivos"
            />
          </label>
          <Btn onClick={() => void start()} disabled={running || pending === 0}>
            {running ? 'Subiendo…' : `Subir ${pending || ''}`.trim()}
          </Btn>
        </div>
        <p className="text-xs text-crema/50">
          Límite por archivo: depende de tu plan de Supabase (en el plan gratuito, 50 MB). Los videos grandes pueden
          superarlo.
        </p>
      </Card>

      {jobs.length > 0 && (
        <ul className="space-y-2">
          {jobs.map((j, i) => (
            <li key={i} className="rounded-md border border-crema/15 bg-carbon-2 p-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="truncate">{j.file.name}</span>
                <span className="shrink-0 font-mono text-[11px] uppercase tracking-widest text-crema-dim">
                  {fmtSize(j.file.size)} ·{' '}
                  {{ queued: 'en espera', working: 'subiendo…', done: 'listo', error: 'error' }[j.status]}
                </span>
              </div>
              {j.message && <Banner kind="error">{j.message}</Banner>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
