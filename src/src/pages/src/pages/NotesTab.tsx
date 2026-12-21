import { useState } from 'react'
import { useContent } from '../../lib/content'
import { db, nextOrder, swapOrder, useTask } from '../../lib/db'
import { SECTIONS, isSectionKey, sectionTitle, type NoteItem, type SectionKey } from '../../lib/types'
import { EmptyNote } from '../../components/Feedback'
import { Banner, Btn, Card, Field, inputCls, MoveButtons } from './ui'

function Row({ n, prev, next, onChanged }: { n: NoteItem; prev?: NoteItem; next?: NoteItem; onChanged: () => Promise<void> }) {
  const { busy, error, run } = useTask()
  const [edit, setEdit] = useState(false)
  const [title, setTitle] = useState(n.title ?? '')
  const [author, setAuthor] = useState(n.author ?? '')
  const [body, setBody] = useState(n.body)
  const swap = (o: NoteItem) => void run(async () => { await swapOrder('notes', n, o); await onChanged() })

  return (
    <li className="space-y-3 rounded-md border border-crema/15 bg-carbon-2 p-3">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-widest text-ambar">
          {sectionTitle(n.section)}
          {n.author ? ` · ${n.author}` : ''}
        </p>
        <p className="line-clamp-3 whitespace-pre-line font-serif text-sm">{n.title ? `${n.title} — ` : ''}{n.body}</p>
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
              if (!window.confirm('¿Eliminar este texto?')) return
              const { error: e } = await db().from('notes').delete().eq('id', n.id)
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
          <Field label="Título (opcional)">
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Quién lo escribe (opcional)">
            <input className={inputCls} value={author} onChange={(e) => setAuthor(e.target.value)} />
          </Field>
          <Field label="Texto">
            <textarea className={inputCls} rows={6} value={body} onChange={(e) => setBody(e.target.value)} />
          </Field>
          <Btn
            disabled={busy || !body.trim()}
            onClick={() =>
              void run(async () => {
                const { error: e } = await db()
                  .from('notes')
                  .update({ title: title.trim() || null, author: author.trim() || null, body: body.trim() })
                  .eq('id', n.id)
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

export default function NotesTab() {
  const { notes, reload } = useContent()
  const { busy, error, run } = useTask()
  const [section, setSection] = useState<SectionKey>('recuerdos')
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [body, setBody] = useState('')

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="font-display text-2xl font-extrabold uppercase">Textos y mensajes</h2>
        <p className="text-sm text-crema-dim">Recuerdos escritos y mensajes de amigos y familiares, tal como los quieran dejar.</p>
        <Field label="Sección">
          <select className={inputCls} value={section} onChange={(e) => isSectionKey(e.target.value) && setSection(e.target.value)}>
            {SECTIONS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Título (opcional)">
          <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Quién lo escribe (opcional)">
          <input className={inputCls} value={author} onChange={(e) => setAuthor(e.target.value)} />
        </Field>
        <Field label="Texto">
          <textarea className={inputCls} rows={6} value={body} onChange={(e) => setBody(e.target.value)} />
        </Field>
        <Btn
          disabled={busy || !body.trim()}
          onClick={() =>
            void run(async () => {
              const { error: e } = await db().from('notes').insert({
                section,
                title: title.trim() || null,
                author: author.trim() || null,
                body: body.trim(),
                sort_order: nextOrder(notes),
              })
              if (e) throw e
              setTitle('')
              setAuthor('')
              setBody('')
              await reload()
            })
          }
        >
          Agregar texto
        </Btn>
        {error && <Banner kind="error">{error}</Banner>}
      </Card>
      {notes.length === 0 ? (
        <EmptyNote>Todavía no hay textos.</EmptyNote>
      ) : (
        <ul className="space-y-3">
          {notes.map((n, i) => (
            <Row key={n.id} n={n} prev={notes[i - 1]} next={notes[i + 1]} onChanged={reload} />
          ))}
        </ul>
      )}
    </div>
  )
}
