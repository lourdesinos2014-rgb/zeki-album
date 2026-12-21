import type { IconKey } from '../lib/types'

const PATHS: Record<IconKey, JSX.Element> = {
  nota: (
    <>
      <path d="M9 18V5l11-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="17" cy="16" r="3" />
    </>
  ),
  mochila: (
    <>
      <path d="M8 7a4 4 0 0 1 8 0" />
      <rect x="5" y="7" width="14" height="14" rx="4" />
      <path d="M9 14h6" />
      <path d="M9 21v-3h6v3" />
    </>
  ),
  brujula: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M16 8l-2 6-6 2 2-6z" />
    </>
  ),
  pelotas: (
    <>
      <circle cx="12" cy="6" r="3" />
      <circle cx="5.5" cy="17" r="3" />
      <circle cx="18.5" cy="17" r="3" />
    </>
  ),
  camara: (
    <>
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  vinilo: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="3" />
      <circle cx="12" cy="12" r="0.6" />
    </>
  ),
  casete: (
    <>
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <circle cx="8" cy="11.5" r="2" />
      <circle cx="16" cy="11.5" r="2" />
      <path d="M8 16h8" />
    </>
  ),
  montana: <path d="M3 20l6-11 4 6 3-4 5 9z" />,
  corazon: <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.5-7 10-7 10z" />,
  estrella: <path d="M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.9 6.4 20l1.3-6.2L3 9.5l6.3-.7z" />,
}

export default function PinIcon({ name, size = 26 }: { name: IconKey; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name] ?? PATHS.estrella}
    </svg>
  )
}
