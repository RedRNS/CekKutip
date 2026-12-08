import { expect, test } from './helpers'

// Widths where the header used to fold: the language and theme switches fell to a second row between
// 768 and 940px, and again between 1000 and 1160px (with the Get extension button).
const WIDTHS = [375, 600, 768, 860, 940, 960, 1000, 1100, 1159, 1160, 1280, 1920]

for (const width of WIDTHS) {
  test(`the header keeps the switches beside the logo at ${width}px, in English and Indonesian`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    for (const lang of ['en', 'id']) {
      if (lang === 'id')
        await page.getByRole('button', { name: 'Switch to Bahasa Indonesia' }).click()
      const row = await page.evaluate(() => {
        const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
        const logo = box('.wordmark')
        const tools = box('.site-header__tools')
        const inner = box('.site-header__inner')
        return {
          // The switches are in the logo's row: they start above where the logo ends.
          sameRow: tools.top < logo.bottom,
          // And inside the page, not pushed past its edge.
          inside: tools.right <= inner.right + 1,
          sideways: document.documentElement.scrollWidth > window.innerWidth,
        }
      })
      expect(row, `${lang} at ${width}px`).toEqual({ sameRow: true, inside: true, sideways: false })
    }
  })
}

test('the painted band on Home is shown whole: its height follows its width, nothing is cut off the top', async ({
  page,
}) => {
  for (const width of [1280, 1600, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    const band = page.locator('.hero__band')
    await expect(band).toBeVisible()
    const { shown, natural } = await band.evaluate((el) => {
      const img = el as HTMLImageElement
      const box = img.getBoundingClientRect()
      // object-fit: cover scales the picture to fill the box; the picture's own ratio against the box's
      // says how much would be cut. Equal ratios mean none.
      return { shown: box.width / box.height, natural: img.naturalWidth / img.naturalHeight }
    })
    expect(Math.abs(shown - natural) / natural, `at ${width}px`).toBeLessThan(0.02)
  }
})
