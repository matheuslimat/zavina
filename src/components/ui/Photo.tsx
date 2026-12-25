import Image from 'next/image'
import { PHOTOS, photoSrc, type PhotoId } from '@/lib/photos'

interface Props {
  id: PhotoId
  alt: string
  sizes: string
  className?: string
  /** Preenche o elemento pai (que precisa ser relative). */
  cover?: boolean
  priority?: boolean
  focus?: string
}

export default function Photo({ id, alt, sizes, className = '', cover, priority, focus }: Props) {
  const [width, height] = PHOTOS[id]
  return cover ? (
    <Image src={photoSrc(id)} alt={alt} fill sizes={sizes} priority={priority} style={focus ? { objectPosition: focus } : undefined} className={`object-cover ${className}`} />
  ) : (
    <Image src={photoSrc(id)} alt={alt} width={width} height={height} sizes={sizes} priority={priority} className={className} />
  )
}
