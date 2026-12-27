import Image from 'next/image'
import styles from './Gallery.module.css'

/** A photo on paper. Under the safelight it is red, otherwise it has its colours. */
export function Printed({
  src,
  alt = '',
  sizes,
  colored = false
}: {
  src: string
  alt?: string
  sizes: string
  /** Always in its colours, whatever the light */
  colored?: boolean
}) {
  return (
    <span className={`${styles.printed} ${colored ? styles.colored : ''}`}>
      <Image src={src} alt={alt} fill sizes={sizes} draggable={false} />
    </span>
  )
}
