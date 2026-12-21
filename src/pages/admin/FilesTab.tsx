import { useMemo, useState } from 'react'
import { useContent } from '../../lib/content'
import { db, swapOrder, useTask } from '../../lib/db'
import { fmtSize, mediaName } from '../../lib/media'
import { removeObjects } from '../../lib/storage'
import { SECTIONS, type MediaItem, type MediaKind } from '../../lib/types'
import StorageImg from '../../components/StorageImg'
import { EmptyNote } from '../../components/Feedback'
import { Banner, Btn, Card, Field, inputCls, MoveButtons } from './ui'

const KIND_LABEL: Record<MediaKind, string> = { photo: 'Foto', video: 'Video', audio: 'Audio' }

function Row({
  m,
  prev,
  next,
  onChanged,
}: {
  m: MediaItem
  prev?: MediaItem
  next?: MediaItem
  onChanged: () => Promise<void>
}) {
  const { albums } = useContent()
  const { busy, error, run } = useTask()
  const [edit, setEdit] = useState(false)
  const [title, setTitle] = useState(m.title ?? '')
  const [description, setDescription] = useState(m.description ?? '')
  const [dateLabel, setDateLabel] = useState(m.date_label ?? '')
  const [albumId, setAlbumId] = useState(m.album_id ?? '')

  const save = () =>
    run(async () => {
      const { error: e } = await db()
        .from('media')
        .update({
          title: title.trim() || null,
          description: description.trim() || null,
          date_label: dateLabel.trim() || null,
          album_id: albumId || null,
        })
        .eq('id', m.id)
      if (e) throw e
      await onChanged()
      setEdit(false)
    })

  const remove = () =>
    run(async () => {
      if (!window.confirm(`¿Eliminar “${mediaName(m)}”? Se borra también el archivo original. No se puede deshacer.`)) return
      const { error: e } = await db().from('media').delete().eq('id', m.id)
      if (e) throw e
      const mediaPaths = [m.view_bucket === 'media' ? m.view_path : null, m.thumb_path].filter(
        (p): p is string => Boolean(p),
      )
      await removeObjects('originals', [m.original_path])
      await removeObjects('media', mediaPaths)
      await onChanged()
    })

  const move = (other?: MediaItem) =>
    run(async () => {
      if (!other) return
      await swapOrder('media', m, other)
      await onChanged()
    })

  return (
    <li className="space-y-3 rounded-md border border-crema/15 bg-carbon-2 p-3">
      <div className="flex gap-3">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded bg-carbon-3">
          {m.kind === 'photo' ? (
            <StorageImg bucket="media" path={m.thumb_path ?? m.view_path} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center font-mono text-[10px] uppercase text-ambar">
              {KIND_LABEL[m.kind]}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm">{mediaName(m)}</p>
          <p className="font-mono text-[10px] uppercase tracking-widest text-crema-dim">
            {KIND_LABEL[m.kind]} {fmtSize(m.size_bytes)} {m.date_label ? `· ${m.date_label}` : ''}
          </p>
          <p className="truncate text-xs text-crema/50">
            {albums.find((a) => a.id === m.album_id)?.title ?? 'Sin álbum'}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <MoveButtons disabled={busy} onUp={prev ? () => void move(prev) : undefined} onDown={next ? () => void move(next) : undefined} />
        <Btn variant="ghost" onClick={() => setEdit((v) => !v)}>
          {edit ? 'Cerrar' : 'Editar'}
        </Btn>
        <Btn variant="danger" disabled={busy} onClick={() => void remove()}>
          Eliminar
        </Btn>
      </div>
      {error && <Banner kind="error">{error}</Banner>}
      {edit && (
        <div className="space-y-3 border-t border-crema/10 pt-3">
          <Field label="Título">
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Fecha (opcional)">
            <input className={inputCls} value={dateLabel} onChange={(e) => setDateLabel(e.target.value)} />
          </Field>
          <Field label="Descripción">
            <textarea className={inputCls} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <Field label="Álbum">
            <select className={inputCls} value={albumId} onChange={(e) => setAlbumId(e.target.value)}>
              <option value="">Sin álbum</option>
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
          <Btn disabled={busy} onClick={() => void save()}>
            {busy ? 'Guardando…' : 'Guardar'}
          </Btn>
        </div>
      )}
    </li>
  )
}

export default function FilesTab() {
  const { media, albums, reload } = useContent()
  const [kind, setKind] = useState<'all' | MediaKind>('all')
  const [albumId, setAlbumId] = useState('all')

  const list = useMemo(
    () =>
      media.filter(
        (m) =>
          (kind === 'all' || m.kind === kind) &&
          (albumId === 'all' || (albumId === 'none' ? !m.album_id : m.album_id === albumId)),
      ),
    [media, kind, albumId],
  )

  return (
    <div className="space-y-4">
      <Card>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tipo">
            <select className={inputCls} value={kind} onChange={(e) => setKind(e.target.value as 'all' | MediaKind)}>
              <option value="all">Todos</option>
              <option value="photo">Fotos</option>
              <option value="video">Videos</option>
              <option value="audio">Audios</option>
            </select>
          </Field>
          <Field label="Álbum">
            <select className={inputCls} value={albumId} onChange={(e) => setAlbumId(e.target.value)}>
              <option value="all">Todos</option>
              <option value="none">Sin álbum</option>
              {albums.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </Card>
      {list.length === 0 ? (
        <EmptyNote>No hay archivos para mostrar. Subilos desde la pestaña “Subir”.</EmptyNote>
      ) : (
        <ul className="space-y-3">
          {list.map((m, i) => (
            <Row key={m.id} m={m} prev={list[i - 1]} next={list[i + 1]} onChanged={reload} />
          ))}
        </ul>
      )}
    </div>
  )
}
