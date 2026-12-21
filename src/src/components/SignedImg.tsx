import { useSignedUrl } from '../lib/storage'

export default function SignedImg({
  bucket,
  path,
  alt,
  className = '',
}: {
  bucket: string
  path: string | null
  alt: string
  className?: string
}) {
  const { url, error } = useSignedUrl(bucket, path)
  if (error) {
    return (
      <div
        className={`${className} flex items-center justify-center bg-carbon-3 p-2 text-center font-mono text-[10px] uppercase tracking-widest text-crema-dim`}
      >
        No disponible
      </div>
    )
  }
  if (!url) return <div className={`${className} animate-pulse bg-carbon-3`} aria-label="Cargando imagen" />
  return <img src={url} alt={alt} loading="lazy" decoding="async" draggable={false} className={className} />
}
