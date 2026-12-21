import { useState } from 'react'
import { useContent } from '../../lib/content'
import { db, nextOrder, swapOrder, useTask } from '../../lib/db'
import { SECTIONS, isSectionKey, type Album, type SectionKey } from '../../lib/types'
import { EmptyNote } from '../../components/Feedback'
import { Banner, Btn, Card, Field, inputCls, MoveButtons } from './ui'

function AlbumRow({
  a,
  prev,
  next,
  count,
  onChanged,
}: {
  a: Album
  prev?: Album
  next?: Album
  count: number
  onChanged: () => Promise<void>
}) {
  const { busy, error, run } = useTask()
  const [edit, setEdit] = useState(false)
  const [title, setTitle] = useState(a.title)
  const [description, setDescription] = useState(a.description ?? '')

  return (
    <li className="space-y-3 rounded-md border border-crema/15 bg-carbon-2 p-3">
      <div>
        <p className="text-base">{a.title}</p>
        <p className="font-mono text-[10px] uppercase tracking-widest text-crema-dim">{count} archivos</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <MoveButtons
          disabled={busy}
          onUp={prev ? () => void run(async () => { await swapOrder('albums', a, prev); await onChanged() }) : undefined}
          onDown={next ? () => void run(async () => { await swapOrder('albums', a, next); await onChanged() }) : undefined}
        />
        <Btn variant="ghost" onClick={() => setEdit((v) => !v)}>
          {edit ? 'Cerrar' : 'Editar'}
        </Btn>
        <Btn
          variant="danger"
          disabled={busy}
          onClick={() =>
            void run(async () => {
              if (!window.confirm(`¿Eliminar el álbum “${a.title}”? Los archivos NO se borran: quedan “sin álbum”.`)) return
              const { error: e } = await db().from('albums').delete().eq('id', a.id)
              if (e) throw e
              await onChanged()
            })
          }
        >
          Eliminar
        </Btn>
      </div>
      {error && <Banner kind="error">{error}</Banner>}
      {edit && (
        <div className="space-y-3 border-t border-crema/10 pt-3">
          <Field label="Nombre">
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Descripción (opcional)">
            <textarea className={inputCls} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <Btn
            disabled={busy || !title.trim()}
            onClick={() =>
              void run(async () => {
                const { error: e } = await db()
                  .from('albums')
                  .update({ title: title.trim(), description: description.trim() || null })
                  .eq('id', a.id)
                if (e) throw e
                await onChanged()
                setEdit(false)
              })
            }
          >
            Guardar
          </Btn>
        </div>
      )}
    </li>
  )
}

export default function AlbumsTab() {
  const { albums, media, reload } = useContent()
  const { busy, error, run } = useTask()
  const [section, setSection] = useState<SectionKey>('infancia')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')

  const create = () =>
    run(async () => {
      const { error: e } = await db()
        .from('albums')
        .insert({
          section,
          title: title.trim(),
          description: description.trim() || null,
          sort_order: nextOrder(albums.filter((a) => a.section === section)),
        })
      if (e) throw e
      setTitle('')
      setDescription('')
      await reload()
    })

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="font-display text-2xl font-extrabold uppercase">Nuevo álbum o categoría</h2>
        <Field label="Sección">
          <select
            className={inputCls}
            value={section}
            onChange={(e) => isSectionKey(e.target.value) && setSection(e.target.value)}
          >
            {SECTIONS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Nombre">
          <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Descripción (opcional)">
          <textarea className={inputCls} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <Btn disabled={busy || !title.trim()} onClick={() => void create()}>
          Crear álbum
        </Btn>
        {error && <Banner kind="error">{error}</Banner>}
      </Card>

      {albums.length === 0 && <EmptyNote>Todavía no hay álbumes.</EmptyNote>}
      {SECTIONS.map((s) => {
        const list = albums.filter((a) => a.section === s.key)
        if (!list.length) return null
        return (
          <section key={s.key} className="space-y-2">
            <h3 className="font-mono text-xs uppercase tracking-widest text-ambar">{s.title}</h3>
            <ul className="space-y-2">
              {list.map((a, i) => (
                <AlbumRow
                  key={a.id}
                  a={a}
                  prev={list[i - 1]}
                  next={list[i + 1]}
                  count={media.filter((m) => m.album_id === a.id).length}
                  onChanged={reload}
                />
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
