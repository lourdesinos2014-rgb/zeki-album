# ZEKI · Álbum digital interactivo

> **Para continuar el trabajo, leé primero [PROGRESS.md](PROGRESS.md).**

Experiencia interactiva en homenaje a Zeki. React + TypeScript + Vite + Tailwind + Framer Motion, con Supabase
(auth, base de datos y almacenamiento privado) y publicación en Vercel.

**No contiene fotos, textos ni fechas inventadas.** Todo el contenido se carga desde el panel privado.

## Qué incluye

- Pantalla inicial **ZEKI** con pins flotantes (bandas, viajes, malabares, música, familia, infancia, recuerdos) con
  profundidad y movimiento sutil (se reduce solo si el dispositivo pide menos movimiento).
- Al tocar un pin se abre una hoja con sus fotos, videos, audios, canciones (reproductor oficial de Spotify/YouTube)
  o textos.
- Seis secciones con álbumes, tiras de negativos, visor de fotos con swipe y reproductores.
- Panel privado `/admin`: subir fotos/videos/audios (varios a la vez), álbumes, pins (ícono, posición, profundidad,
  contenido asociado y orden), canciones y enlaces, textos y mensajes, y quién puede entrar.
- Acceso por **enlace al correo** (sin contraseñas). Solo los correos de la tabla `members` ven el contenido.

## Cómo se guardan los archivos

| Qué | Dónde | Quién lo ve |
|---|---|---|
| Original de toda foto/video/audio | bucket privado `originals` (nunca se modifica) | videos y audios: miembros · fotos originales: solo admin |
| Foto optimizada (máx. 1920 px) y miniatura | bucket privado `media` | miembros |

Todo se muestra con URLs firmadas temporales. Los videos y audios se reproducen desde el original: **no se
transcodifican** (ver "Limitaciones").

## Imágenes de los pins

Cada pin muestra, en este orden: **imagen privada** (subida desde el panel) → **imagen pública** de `public/pins/` →
**ícono SVG**. Sin ningún archivo, todo se ve como antes.

- **Fotos de Zeki y la familia:** `/admin` > Pins > Editar > *Imagen privada* > Guardar. Requiere la migración `0002`.
  Van al bucket privado `media/pins/`, reducidas a 512 px.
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

Sin variables de entorno la app arranca en modo "vista previa" (sin login ni contenido).

1. **Supabase**: creá un proyecto. En *SQL Editor* ejecutá `supabase/migrations/0001_init.sql` y, opcionalmente,
   `supabase/seed.sql` (pins iniciales, una sola vez).
   Después ejecutá `supabase/migrations/0002_pin_images.sql` (imágenes privadas de pins).
2. Registrá al primer administrador (reemplazá el correo) en el SQL Editor:
   ```sql
   insert into public.members (email, role) values (lower('TU_CORREO@ejemplo.com'), 'admin');
   ```
3. En *Authentication > URL Configuration* poné como **Site URL** la dirección del sitio (la de Vercel, o
   `http://localhost:5173` para probar) y agregala también en **Redirect URLs**.
4. Variables de entorno: en `.env.local` completá `VITE_SUPABASE_URL` y
   `VITE_SUPABASE_ANON_KEY` (clave *anon/publishable*). **Nunca** pongas la `service_role` en el frontend.
5. Local: `npm run dev`. Chequeo: `npm run build`.
6. **Vercel**: importá el repo de GitHub, cargá las mismas dos variables en *Settings > Environment Variables* y
   desplegá (preset *Vite*, build `npm run build`, salida `dist`). `vercel.json` ya resuelve las rutas. Cada push a
   `main` vuelve a desplegar.

## Cómo cargar recuerdos (resumen para la familia)

1. Entrá a `/admin` con tu correo (te llega un enlace).
2. **Álbumes**: creá álbumes dentro de cada sección.
3. **Subir**: elegí varios archivos, el álbum y (opcional) una fecha.
4. **Archivos**: poné título, fecha y descripción; reordená o eliminá.
5. **Pins**: abrí un pin y asociale fotos, videos, audios, canciones o textos.
6. **Accesos**: agregá los correos de quienes pueden ver el álbum.

## Seguridad

- RLS activado en todas las tablas; el rol anónimo no tiene acceso a nada.
- Funciones `is_member()` / `is_admin()` con `security definer` y `search_path` fijo.
- Storage privado; escritura solo para administradores.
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
- Pins: se reordenan con botones ↑↓ (accesible en celular), no con arrastrar.
