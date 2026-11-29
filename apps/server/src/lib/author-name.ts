const collapse = (s: string) => s.replace(/\s+/g, ' ').trim()

/**
 * An author as a lookup service writes it. Names come as "Family, Given" or in plain order. For
 * Indonesian names the split is often arbitrary ("Fitria Yulia, Aviv"), so the full name is kept for
 * matching as well. Moved here from the Garuda client so DOAJ reads names the same way.
 */
export function parseAuthorName(name: string): { family: string; full: string } | null {
  const n = collapse(name)
  if (n === '') return null
  if (n.includes(',')) {
    const [family = '', ...rest] = n.split(',')
    const given = collapse(rest.join(' '))
    const fam = collapse(family)
    if (fam === '') return null
    return { family: fam, full: given === '' ? fam : `${given} ${fam}` }
  }
  const words = n.split(' ')
  return { family: words[words.length - 1] as string, full: n }
}
