# ZEKI · Estado del proyecto

Última actualización: 21/12/2026. Leé este archivo y el [README](README.md) antes de tocar nada.

## Terminado
- Álbum base (inicio con pins, seis secciones, panel `/admin`, Supabase, login por enlace). Ya estaba antes de esta etapa.
- Imágenes personalizadas en los pins: privada (Storage) → pública (`public/pins/`) → ícono SVG.
- Subir, reemplazar y quitar la imagen privada de un pin desde el panel.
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
   registrar el admin y configurar las URLs de Auth (README).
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
- Archivos personales solo en Storage privado. Nunca en `public/` ni en el repo.
- En el frontend solo la clave anon. RLS activado; el rol anónimo no accede a nada.
- Conservar originales y generar versiones optimizadas. Canciones comerciales solo con reproductores oficiales
  de Spotify y YouTube.
- Stack: React, TypeScript, Vite, Tailwind, Framer Motion, Supabase, Vercel.
- `image_path` se envía al guardar solo si cambia, para que el panel funcione sin la migración 0002.
- Trabajo por etapas con commits; al cerrar cada una: qué se hizo, qué funciona, qué falta.
