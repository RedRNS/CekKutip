import { art } from '../assets/illustrations'
import type { ArtName } from '../assets/illustrations'

interface Props {
  name: ArtName
  className?: string
  /** Load now (the first screen) instead of when it nears the viewport. */
  eager?: boolean
}

/**
 * A painted illustration. Decorative by design (empty alt, hidden from assistive tech): every one sits
 * beside text that says the same thing. Not printed.
 */
export function Art({ name, className, eager }: Props) {
  const { src, width, height } = art[name]
  return (
    <img
      className={className ? `art ${className}` : 'art'}
      src={src}
      width={width}
      height={height}
      alt=""
      aria-hidden="true"
      decoding="async"
      loading={eager ? 'eager' : 'lazy'}
    />
  )
}
