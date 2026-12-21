import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../lib/auth'
import { db, errMsg, useTask } from '../../lib/db'
import type { Role } from '../../lib/types'
import { ErrorBox, Spinner } from '../../components/Feedback'
import { Banner, Btn, Card, Field, inputCls } from './ui'

interface Member {
  email: string
  role: Role
}

export default function MembersTab() {
  const { email: me } = useAuth()
  const { busy, error, run } = useTask()
  const [members, setMembers] = useState<Member[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [email, setEmail] = useState('')

  const load = useCallback(async () => {
    try {
      const { data, error: e } = await db().from('members').select('email, role').order('email')
      if (e) throw e
      setMembers((data ?? []) as Member[])
      setLoadError(null)
    } catch (e) {
      setLoadError(errMsg(e))
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="font-display text-2xl font-extrabold uppercase">Administradores</h2>
        <p className="text-sm text-crema-dim">
          El álbum es público: no hace falta agregar a nadie para que lo vea. Los correos que agregues acá pueden
          usar este panel y modificar todo (ingresan con contraseña; además, hay que crear su usuario en Supabase).
        </p>
        <Field label="Correo">
          <input className={inputCls} type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Btn
          disabled={busy || !email.includes('@')}
          onClick={() =>
            void run(async () => {
              const { error: e } = await db()
                .from('members')
                .upsert({ email: email.trim().toLowerCase(), role: 'admin' }, { onConflict: 'email' })
              if (e) throw e
              setEmail('')
              await load()
            })
          }
        >
          Agregar administrador
        </Btn>
        {error && <Banner kind="error">{error}</Banner>}
      </Card>

      {loadError && <ErrorBox message={loadError} onRetry={() => void load()} />}
      {!members && !loadError && <Spinner />}
      {members && (
        <ul className="space-y-2">
          {members.map((m) => (
            <li key={m.email} className="flex items-center justify-between gap-3 rounded-md border border-crema/15 bg-carbon-2 p-3">
              <div className="min-w-0">
                <p className="truncate text-sm">{m.email}</p>
                <p className="font-mono text-[10px] uppercase tracking-widest text-crema-dim">
                  {m.role === 'admin' ? 'Administrador' : 'Sin permisos de edición'}
                </p>
              </div>
              <Btn
                variant="danger"
                disabled={busy || m.email === me}
                aria-label={`Quitar ${m.email}`}
                onClick={() =>
                  void run(async () => {
                    if (!window.confirm(`¿Quitar a ${m.email} de la lista?`)) return
                    const { error: e } = await db().from('members').delete().eq('email', m.email)
                    if (e) throw e
                    await load()
                  })
                }
              >
                Quitar
              </Btn>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
