import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../lib/auth'
import { useContent } from '../../lib/content'
import LoginForm from '../../components/LoginForm'
import { ErrorBox, Spinner } from '../../components/Feedback'
import UploadTab from './UploadTab'
import FilesTab from './FilesTab'
import AlbumsTab from './AlbumsTab'
import PinsTab from './PinsTab'
import LinksTab from './LinksTab'
import NotesTab from './NotesTab'
import MembersTab from './MembersTab'

const TABS = [
  { id: 'subir', label: 'Subir' },
  { id: 'archivos', label: 'Archivos' },
  { id: 'albumes', label: 'Álbumes' },
  { id: 'pins', label: 'Pins' },
  { id: 'enlaces', label: 'Canciones y enlaces' },
  { id: 'textos', label: 'Textos' },
  { id: 'miembros', label: 'Accesos' },
] as const

type TabId = (typeof TABS)[number]['id']

function Wrap({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative z-10 mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center gap-6 px-5 py-10 text-center">
      <h1 className="font-display text-5xl font-black uppercase leading-none">Panel</h1>
      {children}
      <Link to="/" className="font-mono text-xs uppercase tracking-widest text-ambar">
        ← Volver al álbum
      </Link>
    </div>
  )
}

export default function AdminPage() {
  const { configured, loading, session, role, roleError, email, signOut } = useAuth()
  const { error, loading: cLoading, reload } = useContent()
  const [tab, setTab] = useState<TabId>('subir')

  if (!configured) {
    return (
      <Wrap>
        <ErrorBox message="Supabase todavía no está configurado. Faltan las variables VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY (ver README). Sin eso el panel no puede guardar nada." />
      </Wrap>
    )
  }
  if (loading) {
    return (
      <Wrap>
        <div className="flex justify-center">
          <Spinner />
        </div>
      </Wrap>
    )
  }
  if (!session) {
    return (
      <Wrap>
        <LoginForm intro="Ingresá con el correo de administrador." />
      </Wrap>
    )
  }
  if (role !== 'admin') {
    return (
      <Wrap>
        <ErrorBox
          message={
            roleError
              ? `No se pudo verificar tu acceso: ${roleError}`
              : 'Esta cuenta no tiene permisos de administración.'
          }
        />
        <button
          type="button"
          onClick={() => void signOut()}
          className="mx-auto rounded-md border border-crema/30 px-4 py-3 font-mono text-xs uppercase tracking-widest"
        >
          Salir
        </button>
      </Wrap>
    )
  }

  return (
    <div className="relative z-10 mx-auto max-w-2xl px-5 pb-safe">
      <header className="sticky top-0 z-20 -mx-5 bg-carbon/90 px-5 pb-2 pt-safe backdrop-blur">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-4xl font-black uppercase leading-none">Panel</h1>
          <div className="flex items-center gap-2">
            <Link to="/" className="rounded-full border border-crema/25 px-4 py-2 font-mono text-[11px] uppercase tracking-widest">
              Ver álbum
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              className="rounded-full border border-crema/25 px-4 py-2 font-mono text-[11px] uppercase tracking-widest"
            >
              Salir
            </button>
          </div>
        </div>
        <p className="mt-1 truncate font-mono text-[10px] text-crema/50">{email}</p>
        <div className="no-scrollbar -mx-5 mt-2 flex gap-2 overflow-x-auto px-5" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`shrink-0 rounded-full border px-4 py-2 font-mono text-[11px] uppercase tracking-widest ${
                tab === t.id ? 'border-ambar bg-ambar text-carbon' : 'border-crema/25 text-crema-dim'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      <main className="space-y-4 py-4">
        {cLoading && <Spinner />}
        {error && <ErrorBox message={error} onRetry={() => void reload()} />}
        {tab === 'subir' && <UploadTab />}
        {tab === 'archivos' && <FilesTab />}
        {tab === 'albumes' && <AlbumsTab />}
        {tab === 'pins' && <PinsTab />}
        {tab === 'enlaces' && <LinksTab />}
        {tab === 'textos' && <NotesTab />}
        {tab === 'miembros' && <MembersTab />}
      </main>
    </div>
  )
}
