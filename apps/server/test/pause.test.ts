import { describe, expect, it } from 'vitest'
import { ServiceUnavailableError } from '../src/lib/http.js'
import { createPause } from '../src/lib/pause.js'

describe('createPause', () => {
  function make(pauseMs = 60_000) {
    let now = 1_000
    const pause = createPause({ now: () => now, pauseMs })
    return {
      pause,
      advance: (ms: number) => {
        now += ms
      },
    }
  }

  it('lets everything through while nothing has failed', () => {
    const { pause } = make()
    expect(() => pause.guard('doaj')).not.toThrow()
  })

  it('turns requests away with the code of the failure that started it, for the service asked about', () => {
    const { pause, advance } = make()
    pause.note(new ServiceUnavailableError('x', 'timeout'))
    advance(30_000)
    try {
      pause.guard('doaj')
      expect.unreachable('guard should have thrown')
    } catch (err) {
      expect(err).toBeInstanceOf(ServiceUnavailableError)
      expect(err).toMatchObject({ service: 'doaj', code: 'timeout' })
    }
  })

  it('lets requests through again once pauseMs has passed', () => {
    const { pause, advance } = make(60_000)
    pause.note(new ServiceUnavailableError('x', 'blocked'))
    advance(59_999)
    expect(() => pause.guard('doaj')).toThrow(ServiceUnavailableError)
    advance(1)
    expect(() => pause.guard('doaj')).not.toThrow()
  })

  it('is not made longer by failures noted while it is active', () => {
    const { pause, advance } = make(60_000)
    pause.note(new ServiceUnavailableError('x', 'blocked'))
    advance(30_000)
    // A request turned away during the pause reports the same kind of error, and must not restart it.
    pause.note(new ServiceUnavailableError('x', 'timeout'))
    advance(30_001) // 60 s after the first failure, not after the second
    expect(() => pause.guard('doaj')).not.toThrow()
  })

  it('keeps the code of the failure that started it, not of a later one', () => {
    const { pause, advance } = make()
    pause.note(new ServiceUnavailableError('x', 'blocked'))
    advance(10_000)
    pause.note(new ServiceUnavailableError('x', 'timeout'))
    expect(() => pause.guard('doaj')).toThrowError(expect.objectContaining({ code: 'blocked' }))
  })

  it('starts again after it has ended', () => {
    const { pause, advance } = make(60_000)
    pause.note(new ServiceUnavailableError('x', 'blocked'))
    advance(60_001)
    pause.note(new ServiceUnavailableError('x', 'server_error'))
    expect(() => pause.guard('doaj')).toThrowError(
      expect.objectContaining({ code: 'server_error' }),
    )
  })

  it('ignores an error that is not a service outage', () => {
    const { pause } = make()
    pause.note(new Error('x'))
    pause.note('a string')
    pause.note(undefined)
    expect(() => pause.guard('doaj')).not.toThrow()
  })
})
