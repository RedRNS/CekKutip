import { beforeEach, describe, expect, it } from 'vitest'
import { art } from '../assets/illustrations'
import { WARM_ORDER, mayWarm, resetWarmForTests, warmIllustrations } from './warm-art'

describe('mayWarm', () => {
  it('warms when the browser says nothing about the connection', () => {
    expect(mayWarm(undefined)).toBe(true)
    expect(mayWarm({})).toBe(true)
  })

  it('warms on 3G and better', () => {
    expect(mayWarm({ effectiveType: '3g' })).toBe(true)
    expect(mayWarm({ effectiveType: '4g' })).toBe(true)
  })

  it.each(['slow-2g', '2g'])('stays off on %s', (effectiveType) => {
    expect(mayWarm({ effectiveType })).toBe(false)
  })

  it('stays off when the person asked the browser to save data', () => {
    expect(mayWarm({ saveData: true, effectiveType: '4g' })).toBe(false)
  })
})

describe('warmIllustrations', () => {
  beforeEach(resetWarmForTests)

  const idle = () => Promise.resolve()

  it('fetches every illustration exactly once, one after the other, the likely clicks first', async () => {
    const asked: string[] = []
    let inFlight = 0
    let overlap = false
    await warmIllustrations({
      idle,
      connection: {},
      load: async (src) => {
        inFlight += 1
        if (inFlight > 1) overlap = true
        asked.push(src)
        await Promise.resolve()
        inFlight -= 1
      },
    })
    expect(overlap).toBe(false)
    expect(asked).toEqual(WARM_ORDER.map((name) => art[name].src))
    expect(new Set(asked).size).toBe(Object.keys(art).length)
  })

  it('names every illustration, so none is left to load on the click', () => {
    expect([...WARM_ORDER].sort()).toEqual(Object.keys(art).sort())
  })

  it('waits for the browser to be idle before each fetch', async () => {
    const log: string[] = []
    await warmIllustrations({
      names: ['students', 'parse'],
      connection: {},
      idle: async () => {
        log.push('idle')
      },
      load: async () => {
        log.push('load')
      },
    })
    expect(log).toEqual(['idle', 'load', 'idle', 'load'])
  })

  it('does nothing when data saving is on, and nothing when it runs a second time', async () => {
    const asked: string[] = []
    const load = async (src: string) => {
      asked.push(src)
    }
    await warmIllustrations({ idle, load, connection: { saveData: true } })
    expect(asked).toEqual([])

    await warmIllustrations({ idle, load, connection: {}, names: ['parse'] })
    await warmIllustrations({ idle, load, connection: {}, names: ['parse'] })
    expect(asked).toHaveLength(1)
  })
})
