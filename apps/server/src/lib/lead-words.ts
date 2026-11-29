/**
 * The first `n` words of a title, as written and joined by single spaces. Null when the title is not
 * longer than `n` words, because then there is nothing shorter to try.
 */
export function leadingWords(title: string, n: number): string | null {
  const words = title.split(/\s+/).filter((w) => w !== '')
  return words.length > n ? words.slice(0, n).join(' ') : null
}
