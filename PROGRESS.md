# ZEKI · Estado del proyecto

Última actualización: 21/12/2026. Leé este archivo y el [README](README.md) antes de tocar nada.

## Acceso de administradores con contraseña (21/12/2026)
- `/admin` usa `signInWithPassword` (correo y contraseña, con mostrar/ocultar y errores en español). Ya no envía enlaces.
- Los usuarios se crean a mano en Supabase (README, "Puesta en marcha", paso 3). No hay recuperación de contraseña.
- Sin cambios en RLS ni migraciones. **No probado con un Supabase real.**

## Álbum público (21/12/2026)
- `/` y `/s/:sección` se ven sin registro ni invitación. `/admin` sigue exigiendo rol `admin`.
- Migración nueva `supabase/migrations/0003_public_album.sql` (no se tocaron `0001` ni `0002`). **Hay que
  ejecutarla en Supabase**: hasta entonces, quien no tenga sesión ve un error de permisos.
- `media` pasa a público (URLs públicas); `originals` sigue privado, con URL firmada para videos y audios publicados.
- La pestaña "Accesos" ahora es "Administradores". Las filas `family` existentes no se borran.
- `SignedImg` pasó a ser `StorageImg`; `useSignedUrl`, `useFileUrl`.

Verificado: `0001` + `0002` + `0003` (dos veces) en PostgreSQL 16 local con `auth` y `storage` simulados: sin
sesión solo se lee contenido y los videos/audios publicados; escribe únicamente el admin. **No probado en Supabase
real ni en iPhone.** El build se verifica en GitHub Actions al hacer push.

## Terminado
- Álbum base (inicio con pins, seis secciones, panel `/admin`, Supabase, login de administradores).
- Imágenes personalizadas en los pins: subida (Storage) → pública (`public/pins/`) → ícono SVG.
- Subir, reemplazar y quitar la imagen de un pin desde el panel.
- `.gitignore` y `.env.example` (antes faltaban, aunque el README los mencionaba).
- Workflow de compilación en GitHub Actions.

## Archivos de esta etapa
Nuevos: `src/lib/pinImages.ts`, `src/components/PinFace.tsx`, `supabase/migrations/0002_pin_images.sql`,
`public/pins/LEEME.txt`, `.env.example`, `.gitignore`, `PROGRESS.md`, `.github/workflows/build.yml`.
Modificados: `src/pages/Home.tsx`, `src/components/PinSheet.tsx`, `src/pages/admin/PinsTab.tsx`, `src/lib/types.ts`, `README.md`.

## Verificaciones
| Comprobación | Resultado |
|---|---|
| Empaquetado con esbuild desde `src/main.tsx` (sintaxis e imports propios; librerías externas sin revisar) | OK |
| `tsc --strict` solo sobre `pinImages.ts` y `types.ts` | OK |
| `PinFace` en Chromium con Storage simulado (8 casos de prioridad y fallback) | OK |
| `npm install` / `npm run build` en GitHub Actions (Node 22, commit `8febf17`) | **OK** (466 módulos) |
| Subida real a Supabase y aspecto en iPhone | **NO probado** |

El entorno del asistente no tiene acceso a npm: el build completo se verifica con
[`.github/workflows/build.yml`](.github/workflows/build.yml), que corre en cada push a `main` (y a mano desde
*Actions > Build > Run workflow*). Primera ejecución exitosa:
https://github.com/lourdesinos2014-rgb/zeki-album/actions/runs/50896538642

Aviso no bloqueante: el JavaScript principal pesa 550 kB (164 kB comprimido) y Vite sugiere dividirlo.
No hay `package-lock.json` (conviene commitear el que genere `npm install`). No hay tests automáticos.

## Falta
1. Supabase: crear proyecto, ejecutar `0001_init.sql`, `seed.sql` (una vez), `0002_pin_images.sql`,
   `0003_public_album.sql`, registrar el admin y crear su usuario con contraseña (README).
2. Vercel: importar el repo y cargar `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
3. Aportar imágenes (`public/pins/LEEME.txt`) y subir las fotos personales desde el panel.
4. Probar en iPhone: inicio, hoja del pin, subida de imagen de pin.
5. Cargar el contenido real (fotos, videos, audios, textos).

## Cómo continuar
- **Desde una computadora:** `git clone https://github.com/lourdesinos2014-rgb/zeki-album` y seguir el README.
- **Desde otro asistente:** darle acceso al repo y pedirle: "Leé PROGRESS.md y README.md, respetá las decisiones
  y continuá desde *Falta*".

## Decisiones que no deben cambiarse
- No rehacer el diseño: rock y música alternativa, viajes/mochileros, fotografía analógica; carbón, crema, bordó,
  rojo gastado y ámbar; sin pasteles ni plantillas genéricas; prioridad iPhone.
- No inventar fechas, historias, frases ni contenido sobre Zeki. No dibujar ni imitar logos oficiales.
- No simular que Supabase funciona si no está conectado.
- El álbum es de lectura pública; solo los administradores modifican. `originals` es privado salvo la
  reproducción de videos y audios publicados.
- Archivos personales solo en Supabase Storage. Nunca en `public/` ni en el repo.
- En el frontend solo la clave anon. RLS activado; el rol anónimo solo lee las tablas de contenido.
- Conservar originales y generar versiones optimizadas. Canciones comerciales solo con reproductores oficiales
  de Spotify y YouTube.
- Stack: React, TypeScript, Vite, Tailwind, Framer Motion, Supabase, Vercel.
- `image_path` se envía al guardar solo si cambia, para que el panel funcione sin la migración 0002.
- Trabajo por etapas con commits; al cerrar cada una: qué se hizo, qué funciona, qué falta.
