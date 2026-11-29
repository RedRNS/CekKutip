import { ServiceUnavailableError } from './http.js'
import type { ServiceErrorCode } from './http.js'

export interface Pause {
  /**
   * Called when a request's turn comes. Throws `ServiceUnavailableError(service, code)` while a pause is
   * active, with the code of the failure that started it. Does nothing otherwise.
   */
  guard(service: string): void
  /** Called with whatever a real attempt threw. Starts a pause when it was a service outage. */
  note(err: unknown): void
}

/**
 * A circuit breaker for one lookup service. After a failure the service is left alone for `pauseMs`: a
 * service that is down or has blocked us would otherwise make every reference wait out its own timeout.
 * The pause is in memory and holds no text.
 *
 * `note` starts a pause only when none is active. A request that was turned away during a pause reports
 * an error too, and must not extend it, or the pause would never end while references keep arriving.
 */
export function createPause(opts: { now?: () => number; pauseMs: number }): Pause {
  const now = opts.now ?? Date.now
  let pausedUntil = 0
  let pausedCode: ServiceErrorCode = 'network'

  return {
    guard(service) {
      if (now() < pausedUntil) throw new ServiceUnavailableError(service, pausedCode)
    },
    note(err) {
      if (!(err instanceof ServiceUnavailableError)) return
      const t = now()
      if (t < pausedUntil) return
      pausedUntil = t + opts.pauseMs
      pausedCode = err.code
    },
  }
}
