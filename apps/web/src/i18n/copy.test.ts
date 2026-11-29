import { describe, expect, it } from 'vitest'
import { en } from './en'
import { id } from './id'

function collect(value: unknown, path: string, out: { path: string; text: string }[]) {
  if (typeof value === 'string') out.push({ path, text: value })
  else if (Array.isArray(value)) value.forEach((v, i) => collect(v, `${path}[${i}]`, out))
  else if (value && typeof value === 'object')
    for (const [k, v] of Object.entries(value)) collect(v, `${path}.${k}`, out)
}

const strings = (dict: unknown) => {
  const out: { path: string; text: string }[] = []
  collect(dict, '', out)
  return out
}

/** Words the brief bans in UI copy. "plagiarism" is allowed only in the required "does not do" list. */
const BANNED = [
  /\bfake\b/i,
  /\bfraud/i,
  /\bcheat/i,
  /\bliar\b/i,
  /\bpalsu\b/i,
  /\bcurang/i,
  /supercharge/i,
  /seamless/i,
  /\bunlock/i,
  /revolutioniz/i,
  /\bmagic/i,
  /\bpowerful\b/i,
  /cutting-edge/i,
  /AI-powered/i,
  /^welcome to/i,
]
const EMOJI = /\p{Extended_Pictographic}/u

describe.each([
  ['en', en],
  ['id', id],
])('copy deck (%s)', (_name, dict) => {
  const all = strings(dict)

  it('contains no banned words', () => {
    for (const { path, text } of all) {
      for (const re of BANNED) expect(text, `${path} matches ${re}`).not.toMatch(re)
    }
  })

  it('contains no emoji', () => {
    for (const { path, text } of all) expect(text, path).not.toMatch(EMOJI)
  })

  it('mentions plagiarism only in the "does not do" list', () => {
    for (const { path, text } of all) {
      if (/plagiari/i.test(text)) expect(path).toMatch(/^\.home\.notItems/)
    }
  })

  it('never accuses: no "misconduct" outside the disclaimer sentences', () => {
    for (const { path, text } of all) {
      if (/misconduct|pelanggaran/i.test(text)) {
        expect(path).toMatch(/statement|limits|notItems/)
      }
    }
  })
})

/**
 * DOAJ and CORE (DECISIONS 148 to 150). The pages that name the sources must say what is sent (only the
 * title), when each is asked, and that CORE is conditional: the server may have it off, so the static
 * pages are written to be true in both states.
 */
describe.each([
  [
    'en',
    en,
    {
      journalArticle: /journal article/i,
      thesis: /\bthes(is|es)\b/i,
      conditional: /if the site operator turns it on/,
      onlyTitle: /only the title is sent/i,
      alone: /alone/,
      dataFromCore: /Data from CORE comes from https:\/\/core\.ac\.uk\//,
      garudaPhrase: 'is also sent, alone, to Garuda',
      asked: /asked last/i,
    },
  ],
  [
    'id',
    id,
    {
      journalArticle: /artikel jurnal/i,
      thesis: /skripsi/i,
      conditional: /bila pengelola situs mengaktifkannya/,
      onlyTitle: /yang dikirim hanya judul/i,
      alone: /sendirian/,
      dataFromCore: /Data dari CORE berasal dari https:\/\/core\.ac\.uk\//,
      garudaPhrase: 'dikirim juga, sendirian, ke Garuda',
      asked: /ditanya terakhir/i,
    },
  ],
] as const)('sources named on the pages (%s)', (_name, dict, p) => {
  const service = (name: string) => dict.about.services.find((s) => s.name === name)

  it('lists DOAJ and CORE among the services, with their addresses', () => {
    expect(service('DOAJ')?.url).toBe('https://doaj.org/')
    expect(service('CORE')?.url).toBe('https://core.ac.uk/')
    const names = dict.about.services.map((s) => s.name)
    expect(names.indexOf('Garuda')).toBeLessThan(names.indexOf('DOAJ'))
    expect(names.indexOf('DOAJ')).toBeLessThan(names.indexOf('CORE'))
  })

  it('says DOAJ is asked only for a journal article, and only the title is sent', () => {
    const text = service('DOAJ')?.text ?? ''
    expect(text).toMatch(p.journalArticle)
    expect(text).toMatch(p.onlyTitle)
  })

  it('says CORE is for theses, conditional on the site operator, and only the title is sent', () => {
    const text = service('CORE')?.text ?? ''
    expect(text).toMatch(p.thesis)
    expect(text).toMatch(p.conditional)
    expect(text).toMatch(p.onlyTitle)
  })

  it('names CORE as the source of its data, in words, with its address and no logo', () => {
    const core = service('CORE')
    expect(core?.text).toMatch(p.dataFromCore)
    expect(core?.url).toContain('core.ac.uk')
    expect(JSON.stringify(dict)).not.toMatch(/powered by CORE|core-logo/i)
  })

  it('no longer says Garuda is asked last', () => {
    expect(service('Garuda')?.text).not.toMatch(p.asked)
  })

  it('keeps operational numbers (limits, pauses) off the public pages', () => {
    for (const name of ['DOAJ', 'CORE']) expect(service(name)?.text, name).not.toMatch(/\d/)
  })

  it('keeps the Garuda phrase on the Privacy page whole, and adds DOAJ and CORE to it', () => {
    const items = dict.privacy.items
    expect(items.filter((s) => s.includes(p.garudaPhrase))).toHaveLength(1)
    const item = items.find((s) => s.includes(p.garudaPhrase)) ?? ''
    expect(item).toContain('DOAJ')
    expect(item).toContain('CORE')
    expect(item).toMatch(p.journalArticle)
    expect(item).toMatch(p.thesis)
    expect(item).toMatch(p.conditional)
    expect(item).toMatch(p.alone)
  })

  it('names DOAJ and CORE where the home page and How it works list the sources', () => {
    const notice = dict.home.notice
    expect(notice).toContain('DOAJ')
    expect(notice).toContain('CORE')
    expect(notice).toMatch(p.conditional)
    const retrieve = dict.home.steps.find((s) => s.name === 'Retrieve')?.text ?? ''
    expect(retrieve).toContain('DOAJ')
    expect(retrieve).toContain('CORE')
    expect(retrieve).toMatch(p.conditional)
    expect(dict.how.limits[0]).toContain('DOAJ')
    expect(dict.how.limits[0]).toContain('CORE')
  })

  it('names the sources in order under the diagram, with no absolute claim about when OpenAlex is asked', () => {
    // T2 asks OpenAlex for a second look even when Crossref has a close title that did not verify, so
    // "only when no close title was found" would be false.
    const note = dict.how.diagramNote
    const order = ['Crossref', 'OpenAlex', 'Garuda', 'DOAJ', 'CORE'].map((name) =>
      note.indexOf(name),
    )
    expect(order.every((at) => at >= 0)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
    expect(note).toMatch(p.conditional)
    expect(note).not.toMatch(/only when|hanya bila/i)
  })

  it('keeps every note in the diagram short enough for its box (DECISIONS 142)', () => {
    // The box is 248 units wide and the text is about 8 units a character: 26 characters is the longest that fits.
    for (const step of dict.how.diagramSteps)
      expect(step.note.length, step.name).toBeLessThanOrEqual(26)
  })

  it('does not count the sources in the Retrieve box: how many one reference reaches depends on its type', () => {
    const note = dict.how.diagramSteps.find((s) => s.name === 'Retrieve')?.note ?? ''
    expect(note).not.toBe('')
    expect(note).not.toMatch(
      /\d|\b(?:one|two|three|four|five|six|satu|dua|tiga|empat|lima|enam)\b/i,
    )
  })

  it('labels the ablations without DOAJ (A6) and without CORE (A7)', () => {
    expect(dict.evaluation.results.ablations.a6).toMatch(/^A6: .*DOAJ/)
    expect(dict.evaluation.results.ablations.a7).toMatch(/^A7: .*CORE/)
    for (const key of ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7']) {
      expect(dict.evaluation.results.ablations[key], key).toBeTruthy()
    }
  })
})

describe('copy deck parity', () => {
  it('has the same keys in both languages', () => {
    const keys = (d: unknown) => strings(d).map((s) => s.path)
    expect(keys(id)).toEqual(keys(en))
  })

  it('keeps verdict names untranslated', () => {
    for (const k of ['verified', 'mismatch', 'suspect', 'out_of_index'] as const) {
      expect(id.verdict[k]).toBe(en.verdict[k])
    }
  })

  it('keeps reason placeholders intact in both languages', () => {
    const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',')
    for (const k of Object.keys(en.reasons) as (keyof typeof en.reasons)[]) {
      expect(ph(id.reasons[k]), k).toBe(ph(en.reasons[k]))
    }
  })
})

/**
 * The retraction note (DECISIONS, retraction note) uses what Crossref and OpenAlex say, and what they say is
 * incomplete. The About page says so on their entries, and names no third party: only services CekKutip asks.
 */
describe.each([
  ['en', en, { retracted: /retracted/i, incomplete: /incomplete/i }],
  ['id', id, { retracted: /ditarik/i, incomplete: /tidak lengkap/i }],
] as const)('where retraction notes come from (%s)', (_name, dict, p) => {
  const service = (name: string) => dict.about.services.find((s) => s.name === name)?.text ?? ''

  it('says on the Crossref and OpenAlex entries that a note can show a retraction, and that the data is incomplete', () => {
    for (const name of ['Crossref', 'OpenAlex']) {
      expect(service(name), name).toMatch(p.retracted)
      expect(service(name), name).toMatch(p.incomplete)
    }
  })

  it('does not name a third party for it', () => {
    expect(JSON.stringify(dict)).not.toMatch(/retraction watch/i)
  })
})
