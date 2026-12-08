/*
 * The owner's hand-painted illustrations, cut from their white ground (transparent WebP) and trimmed to
 * the painted area. Sizes are the real pixel sizes, so the browser reserves the space before they load.
 * They are decorative: the text beside each one says everything it shows.
 */
import booksAndVerdicts from './books-and-verdicts.webp'
import compare from './compare.webp'
import heroBand from './hero-band.webp'
import mismatch from './mismatch.webp'
import openBook from './open-book.webp'
import outOfIndex from './out-of-index.webp'
import parse from './parse.webp'
import retrieve from './retrieve.webp'
import students from './students.webp'
import suspect from './suspect.webp'
import verified from './verified.webp'
import verifiedStamp from './verified-stamp.webp'
import webAndPhone from './web-and-phone.webp'

export interface Illustration {
  src: string
  width: number
  height: number
}

export const art = {
  'books-and-verdicts': { src: booksAndVerdicts, width: 1400, height: 819 },
  compare: { src: compare, width: 900, height: 711 },
  'hero-band': { src: heroBand, width: 2400, height: 479 },
  mismatch: { src: mismatch, width: 900, height: 711 },
  'open-book': { src: openBook, width: 1400, height: 1039 },
  'out-of-index': { src: outOfIndex, width: 900, height: 522 },
  parse: { src: parse, width: 900, height: 986 },
  retrieve: { src: retrieve, width: 900, height: 620 },
  students: { src: students, width: 1500, height: 883 },
  suspect: { src: suspect, width: 900, height: 747 },
  verified: { src: verified, width: 900, height: 810 },
  'verified-stamp': { src: verifiedStamp, width: 900, height: 773 },
  'web-and-phone': { src: webAndPhone, width: 1400, height: 933 },
} as const satisfies Record<string, Illustration>

export type ArtName = keyof typeof art
