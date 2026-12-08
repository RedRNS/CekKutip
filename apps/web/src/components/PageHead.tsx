import type { ReactNode } from 'react'
import type { ArtName } from '../assets/illustrations'
import { Art } from './Art'

interface Props {
  title: string
  lede?: string
  art?: ArtName
  children?: ReactNode
}

/** The top of every inner page: the title and lede on the left, a painted scene on the right. */
export function PageHead({ title, lede, art, children }: Props) {
  return (
    <div className={art ? 'page-head page-head--art' : 'page-head'}>
      <div className="page-head__text">
        <h1>{title}</h1>
        {lede && <p className="lede">{lede}</p>}
        {children}
      </div>
      {art && (
        <div className="page-head__art print-hide">
          <Art name={art} eager />
        </div>
      )}
    </div>
  )
}
