import type { MediaItem, NoteItem, ResolvedItem } from '../lib/types'
import StorageImg from './StorageImg'
import { AudioPlayer, Caption, EmbedPlayer, VideoPlayer } from './Players'

export function NoteCard({ note }: { note: NoteItem }) {
  return (
    <article className="rounded-sm bg-crema px-5 py-5 text-carbon shadow-[0_8px_30px_rgba(0,0,0,0.45)]">
      {note.title && <h3 className="mb-2 font-display text-2xl font-extrabold uppercase leading-none">{note.title}</h3>}
      <p className="whitespace-pre-line font-serif text-base leading-relaxed">{note.body}</p>
      {note.author && (
        <p className="mt-3 font-mono text-[11px] uppercase tracking-widest text-bordo">— {note.author}</p>
      )}
    </article>
  )
}

export default function ItemView({
  item,
  onOpenMedia,
}: {
  item: ResolvedItem
  onOpenMedia: (m: MediaItem) => void
}) {
  if (item.kind === 'note') return <NoteCard note={item.note} />
  if (item.kind === 'link') return <EmbedPlayer link={item.link} />
  const m = item.media
  if (m.kind === 'audio') return <AudioPlayer media={m} />
  if (m.kind === 'video') {
    return (
      <div>
        <VideoPlayer media={m} />
        <Caption title={m.title} date={m.date_label} text={m.description} />
      </div>
    )
  }
  return (
    <figure>
      <button
        type="button"
        onClick={() => onOpenMedia(m)}
        aria-label={`Ampliar ${m.title || 'fotografía'}`}
        className="block w-full overflow-hidden rounded-sm bg-black p-2 shadow-[0_8px_30px_rgba(0,0,0,0.5)]"
      >
        <StorageImg
          bucket={m.view_bucket}
          path={m.view_path}
          alt={m.title || m.description || 'Fotografía'}
          className="mx-auto max-h-[60vh] w-auto max-w-full object-contain"
        />
      </button>
      <Caption title={m.title} date={m.date_label} text={m.description} />
    </figure>
  )
}
