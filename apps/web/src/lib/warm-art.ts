/*
 * The painted illustrations are separate files, and a page's picture used to be fetched only when the
 * person opened that page: one to two seconds of an empty space on a slow connection. Once the first
 * page has finished loading, the browser fetches the rest quietly, one at a time, only when it is idle
 * and at low priority, so a click on another page finds its picture already in the cache.
 *
 * It asks for nothing the site does not already serve (same origin, the same files the pages use), sends
 * no text, and stays off for a person who has asked for less data or is on a very slow connection.
 */
import { art } from '../assets/illustrations'
import type { ArtName } from '../assets/illustrations'

/**
 * Most likely click first: the picture each other page opens with, then the Home pictures that sit
 * below the fold, and the wide band last (the Home page itself loads it at once).
 */
export const WARM_ORDER: readonly ArtName[] = [
  'open-book',
  'web-and-phone',
  'books-and-verdicts',
  'students',
  'verified-stamp',
  'out-of-index',
  'parse',
  'retrieve',
  'compare',
  'verified',
  'mismatch',
  'suspect',
  'hero-band',
]

interface Connection {
  saveData?: boolean
  effectiveType?: string
}

/** False for a person who asked the browser to save data, or whose connection is 2G or slower. */
export function mayWarm(connection?: Connection): boolean {
  if (!connection) return true
  if (connection.saveData) return false
  return connection.effectiveType !== 'slow-2g' && connection.effectiveType !== '2g'
}

function loadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image()
    img.fetchPriority = 'low'
    img.decoding = 'async'
    // A failed fetch is not an error worth showing: the page asks for the picture again when it needs it.
    img.onload = () => resolve()
    img.onerror = () => resolve()
    img.src = src
  })
}

function whenIdle(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestIdleCallback === 'function')
      requestIdleCallback(() => resolve(), { timeout: 2000 })
    else setTimeout(resolve, 200)
  })
}

export interface WarmOptions {
  names?: readonly ArtName[]
  load?: (src: string) => Promise<void>
  idle?: () => Promise<void>
  connection?: Connection
}

let started = false

/** Fetches the illustrations one by one. Runs once per page load, and resolves when it is done. */
export async function warmIllustrations(options: WarmOptions = {}): Promise<void> {
  const {
    names = WARM_ORDER,
    load = loadImage,
    idle = whenIdle,
    connection = typeof navigator === 'undefined'
      ? undefined
      : (navigator as Navigator & { connection?: Connection }).connection,
  } = options
  if (started || !mayWarm(connection)) return
  started = true
  for (const name of names) {
    await idle()
    await load(art[name].src)
  }
}

/** For tests only: lets the function run again. */
export function resetWarmForTests(): void {
  started = false
}

/** Starts after the page has loaded, so it never competes with the first screen. */
export function warmWhenLoaded(): void {
  if (document.readyState === 'complete') void warmIllustrations()
  else window.addEventListener('load', () => void warmIllustrations(), { once: true })
}
