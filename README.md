# ZEKI · Álbum digital interactivo

> **Para continuar el trabajo, leé primero [PROGRESS.md](PROGRESS.md).**

Experiencia interactiva en homenaje a Zeki. React + TypeScript + Vite + Tailwind + Framer Motion, con Supabase
(base de datos, almacenamiento y acceso de administradores) y publicación en Vercel.

**El álbum es público:** cualquiera que tenga la dirección puede verlo, sin cuenta ni invitación. Solo los
administradores pueden modificarlo.

**No contiene fotos, textos ni fechas inventadas.** Todo el contenido se carga desde el panel `/admin`.

## Qué incluye

- Pantalla inicial **ZEKI** con pins flotantes (bandas, viajes, malabares, música, familia, infancia, recuerdos) con
  profundidad y movimiento sutil (se reduce solo si el dispositivo pide menos movimiento).
- Al tocar un pin se abre una hoja con sus fotos, videos, audios, canciones (reproductor oficial de Spotify/YouTube)
  o textos.
- Seis secciones con álbumes, tiras de negativos, visor de fotos con swipe y reproductores.
- Panel `/admin` (solo administradores): subir fotos/videos/audios (varios a la vez), álbumes, pins (ícono,
  posición, profundidad, contenido asociado y orden), canciones y enlaces, textos y mensajes, y administradores.
- `/` y `/s/:sección` se ven sin iniciar sesión. El panel usa **correo y contraseña**.

## Modelo de acceso

| Qué | Sin sesión | Administrador (`members.role = 'admin'`) |
|---|---|---|
| Tablas `pins`, `pin_items`, `albums`, `media`, `links`, `notes` | ver | ver, crear, editar, borrar |
| Tabla `members` (correos) | nada | ver y editar |
| Bucket `media` (público): fotos optimizadas, miniaturas, imágenes de pins | ver por URL | subir y borrar |
| Bucket `originals` (privado): `video/` y `audio/` publicados | reproducir con URL firmada | ver, subir y borrar |
| Bucket `originals`: fotos originales y archivos sueltos | nada | ver, subir y borrar |

Videos y audios se reproducen desde el original: **no se transcodifican** (ver "Limitaciones").

**Antes de cargar algo, tené en cuenta que es público:**

- Todo lo que se guarde en las tablas se puede leer, incluso lo que no aparece en pantalla: pins ocultos,
  archivos sin álbum, nombres de archivo y autores de textos.
- Los videos y audios se publican tal como se subieron, con sus metadatos (un video de celular puede incluir la
  ubicación GPS). Quitalos antes de subir si no querés compartirlos. Las fotos optimizadas no llevan metadatos.
- Conviene tener el permiso de las personas que aparecen en fotos, videos y audios.
- El sitio sigue con `noindex`, así que no debería aparecer en buscadores, pero el enlace se puede reenviar.

## Imágenes de los pins

Cada pin muestra, en este orden: **imagen subida desde el panel** → **imagen pública** de `public/pins/` →
**ícono SVG**. Sin ningún archivo, todo se ve como antes.

- **Fotos de Zeki y la familia:** `/admin` > Pins > Editar > *Imagen del pin* > Guardar. Requiere la migración `0002`.
  Van al bucket público `media/pins/`, reducidas a 512 px.
- **Logos e imágenes no personales:** `public/pins/` (nombres en [public/pins/LEEME.txt](public/pins/LEEME.txt)).
  **Todo lo que esté ahí es público** y, como este repositorio es público, también lo que se suba a GitHub.
  Los logos de Viejas Locas y Rupatrupa son de sus titulares: usar el material oficial y verificar el permiso.
- La imagen pública se asigna por el nombre del pin (`src/lib/pinImages.ts`): si lo renombrás, actualizá esa lista.

## Puesta en marcha

Requiere Git y Node.js (recomendado 22, la versión que usa GitHub Actions para verificar el build).

```bash
git clone https://github.com/lourdesinos2014-rgb/zeki-album
cd zeki-album
npm install
cp .env.example .env.local   # completar los dos valores
npm run dev                  # http://localhost:5173
npm run build                # chequeo de tipos + compilación
```

Sin variables de entorno la app arranca en modo "vista previa" (sin contenido).

1. **Supabase**: creá un proyecto. En *SQL Editor* ejecutá `supabase/migrations/0001_init.sql` y, opcionalmente,
   `supabase/seed.sql` (pins iniciales, una sola vez).
   Después ejecutá `supabase/migrations/0002_pin_images.sql` (imágenes de pins) y
   `supabase/migrations/0003_public_album.sql` (acceso público). Si volvés a ejecutar `0001`, ejecutá `0003` otra vez.
2. Registrá al primer administrador (reemplazá el correo) en el SQL Editor:
   ```sql
   insert into public.members (email, role) values (lower('TU_CORREO@ejemplo.com'), 'admin');
   ```
3. Creá el usuario de cada administrador en *Authentication > Users > Add user > Create new user*: el mismo correo
   del paso 2, una contraseña segura y **Auto Confirm User** marcado. El correo tiene que estar en `members` y en
   *Users*: agregarlo en la pestaña "Administradores" no crea la cuenta.
   - El proveedor *Email* debe estar activado. Dejá la confirmación de correo activada y desactivá
     *Allow new users to sign up*: las cuentas se crean a mano.
   - Si el usuario ya existía del acceso anterior por enlace, no tiene contraseña: borralo en *Users* y volvé a
     crearlo. Su rol en `members` se conserva.
   - El sitio no tiene recuperación de contraseña. Si se olvida, repetí el paso anterior.
4. Variables de entorno: en `.env.local` completá `VITE_SUPABASE_URL` y
   `VITE_SUPABASE_ANON_KEY` (clave *anon/publishable*). **Nunca** pongas la `service_role` en el frontend.
5. Local: `npm run dev`. Chequeo: `npm run build`.
6. **Vercel**: importá el repo de GitHub, cargá las mismas dos variables en *Settings > Environment Variables* y
   desplegá (preset *Vite*, build `npm run build`, salida `dist`). `vercel.json` ya resuelve las rutas. Cada push a
   `main` vuelve a desplegar.

## Cómo cargar recuerdos (administradores)

1. Entrá a `/admin` con tu correo y contraseña.
2. **Álbumes**: creá álbumes dentro de cada sección.
3. **Subir**: elegí varios archivos, el álbum y (opcional) una fecha.
4. **Archivos**: poné título, fecha y descripción; reordená o eliminá.
5. **Pins**: abrí un pin y asociale fotos, videos, audios, canciones o textos.
6. **Administradores**: agregá solo a quienes vayan a editar y creales el usuario en Supabase (paso 3 de arriba). Para ver el álbum no hace falta.

## Seguridad

- RLS activado en todas las tablas. El rol anónimo solo tiene `SELECT` sobre las tablas de contenido y ningún
  acceso a `members`.
- Crear, editar y borrar (tablas y Storage) exige `is_admin()`, con `security definer` y `search_path` fijo.
- En el navegador se usa solo la clave anon; nunca la `service_role`.
- `.env*` y carpetas de archivos personales están en `.gitignore`. No subas fotos al repositorio.
- `noindex` en el sitio y encabezados de seguridad en `vercel.json`.

## Limitaciones conocidas (honestas)

- Videos y audios no se convierten a un formato optimizado; hacerlo requiere un proceso de servidor (por ejemplo una
  Edge Function con ffmpeg). Hoy se reproducen tal como se subieron.
- Los audios de WhatsApp `.opus` pueden no reproducirse en iPhone; el reproductor lo avisa y ofrece abrir el archivo.
  Recomendado convertirlos a `.m4a`/`.mp3` antes de subir.
- Fotos HEIC: el navegador debe poder decodificarlas; si no, se informa el error y no se sube (exportar a JPG).
- Límite de tamaño por archivo según plan de Supabase (50 MB en gratuito).
- La subida muestra estado por archivo, no porcentaje de bytes.
- Una imagen borrada del bucket público puede seguir accesible un tiempo por caché.
- Pins: se reordenan con botones ↑↓ (accesible en celular), no con arrastrar.
