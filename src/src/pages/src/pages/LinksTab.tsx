import { useState } from 'react'
import { useContent } from '../../lib/content'
import { db, nextOrder, swapOrder, useTask } from '../../lib/db'
import { parseLink } from '../../lib/embed'
import { SECTIONS, type LinkItem } from '../../lib/types'
import { EmptyNote } from '../../components/Feedback'
import { Banner, Btn, Card, Field, inputCls, MoveButtons } from './ui'

function AlbumSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { albums } = useContent()
  return (
    <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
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
  )
}

function Row({ l, prev, next, onChanged }: { l: LinkItem; prev?: LinkItem; next?: LinkItem; onChanged: () => Promise<void> }) {
  const { albums } = useContent()
  const { busy, error, run } = useTask()
  const [edit, setEdit] = useState(false)
  const [title, setTitle] = useState(l.title ?? '')
  const [description, setDescription] = useState(l.description ?? '')
  const [albumId, setAlbumId] = useState(l.album_id ?? '')
  const swap = (o: LinkItem) => void run(async () => { await swapOrder('links', l, o); await onChanged() })

  return (
    <li className="space-y-3 rounded-md border border-crema/15 bg-carbon-2 p-3">
      <div>
        <p className="truncate text-base">{l.title || l.url}</p>
        <p className="truncate font-mono text-[10px] uppercase tracking-widest text-crema-dim">
          {l.provider} · {albums.find((a) => a.id === l.album_id)?.title ?? 'Sin álbum'}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <MoveButtons disabled={busy} onUp={prev ? () => swap(prev) : undefined} onDown={next ? () => swap(next) : undefined} />
        <Btn variant="ghost" onClick={() => setEdit((v) => !v)}>
          {edit ? 'Cerrar' : 'Editar'}
        </Btn>
        <Btn
          variant="danger"
          disabled={busy}
          onClick={() =>
            void run(async () => {
              if (!window.confirm('¿Eliminar este enlace?')) return
              const { error: e } = await db().from('links').delete().eq('id', l.id)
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
          <Field label="Título">
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Descripción">
            <textarea className={inputCls} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <Field label="Álbum">
            <AlbumSelect value={albumId} onChange={setAlbumId} />
          </Field>
          <Btn
            disabled={busy}
            onClick={() =>
              void run(async () => {
                const { error: e } = await db()
                  .from('links')
                  .update({ title: title.trim() || null, description: description.trim() || null, album_id: albumId || null })
                  .eq('id', l.id)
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

export default function LinksTab() {
  const { links, reload } = useContent()
  const { busy, error, run } = useTask()
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [albumId, setAlbumId] = useState('')

  const parsed = url.trim() ? parseLink(url) : null
  const valid = (() => {
    try {
      const u = new URL(url.trim())
      return u.protocol === 'https:' || u.protocol === 'http:'
    } catch {
      return false
    }
  })()

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="font-display text-2xl font-extrabold uppercase">Canciones y enlaces</h2>
        <p className="text-sm text-crema-dim">
          Pegá enlaces oficiales de Spotify o YouTube: se muestran con su reproductor oficial. No se descarga ni se
          aloja música protegida.
        </p>
        <Field label="Enlace">
          <input
            className={inputCls}
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://open.spotify.com/… o https://youtu.be/…"
          />
        </Field>
        {parsed && valid && (
          <p className="text-xs text-crema-dim">
            Detectado: {parsed.provider === 'other' ? 'otro sitio (se mostrará como enlace)' : parsed.provider}
            {parsed.provider !== 'other' && !parsed.embedUrl ? ' — pero no se pudo armar el reproductor con ese enlace' : ''}
          </p>
        )}
        <Field label="Título (opcional)">
          <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Descripción (opcional)">
          <textarea className={inputCls} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <Field label="Álbum">
          <AlbumSelect value={albumId} onChange={setAlbumId} />
        </Field>
        <Btn
          disabled={busy || !valid}
          onClick={() =>
            void run(async () => {
              const p = parseLink(url)
              const { error: e } = await db().from('links').insert({
                provider: p.provider,
                url: url.trim(),
                title: title.trim() || null,
                description: description.trim() || null,
                album_id: albumId || null,
                sort_order: nextOrder(links),
              })
              if (e) throw e
              setUrl('')
              setTitle('')
              setDescription('')
              await reload()
            })
          }
        >
          Agregar enlace
        </Btn>
        {error && <Banner kind="error">{error}</Banner>}
      </Card>
      {links.length === 0 ? (
        <EmptyNote>Todavía no hay enlaces.</EmptyNote>
      ) : (
        <ul className="space-y-3">
          {links.map((l, i) => (
            <Row key={l.id} l={l} prev={links[i - 1]} next={links[i + 1]} onChanged={reload} />
          ))}
        </ul>
      )}
    </div>
  )
}
