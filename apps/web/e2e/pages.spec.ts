import { FORMAT_PAGE_ENABLED } from '../src/features'
import {
  checkButton,
  expect,
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  rows,
  test,
} from './helpers'

const PAGES = [
  {
    path: '/',
    title: 'Check a reference list',
    h1: 'Check references with confidence',
  },
  ...(FORMAT_PAGE_ENABLED
    ? [{ path: '/format', title: 'Fix reference formatting', h1: 'Fix reference formatting' }]
    : []),
  { path: '/how-it-works', title: 'How it works', h1: 'How a check works' },
  { path: '/evaluation', title: 'Evaluation', h1: 'Evaluation' },
  { path: '/extension', title: 'Browser extension', h1: 'Browser extension' },
  { path: '/about', title: 'About', h1: 'About CekKutip' },
  { path: '/privacy', title: 'Privacy', h1: 'Privacy' },
]

for (const p of PAGES) {
  test(`${p.path} loads directly, has one h1, the right title, and no axe violations`, async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.goto(p.path)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(p.h1)
    await expect(page).toHaveTitle(`${p.title} · CekKutip`)
    await expectNoAxeViolations(page)
    await page.setViewportSize({ width: 375, height: 700 })
    await expectNoHorizontalScroll(page)
    expect(errors).toEqual([]) // nothing blocked by the Content Security Policy, no script errors
  })
}

test('navigation reaches every page, and Privacy is in the footer', async ({ page }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Main' })
  if (FORMAT_PAGE_ENABLED) {
    await nav.getByRole('link', { name: 'Format' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fix reference formatting')
  }
  await nav.getByRole('link', { name: 'How it works' }).click()
  await expect(page).toHaveURL(/\/how-it-works$/)
  await expect(nav.getByRole('link', { name: 'How it works' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await nav.getByRole('link', { name: 'Evaluation' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Evaluation')
  await nav.getByRole('link', { name: 'About' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('About CekKutip')
  await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacy')
  await nav.getByRole('link', { name: 'Check' }).click()
  await expect(page).toHaveURL(/\/$/)
})

test('the Format page is hidden: no link, no privacy line, and its address is not found', async ({
  page,
}) => {
  test.skip(FORMAT_PAGE_ENABLED, 'The Format page is shown')
  await page.goto('/')
  await expect(
    page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Format' }),
  ).toHaveCount(0)
  await page.goto('/format')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found')
  await page.goto('/privacy')
  await expect(page.getByRole('main')).not.toContainText('Format page')
})

test('the Evaluation page shows no numbers before there are results', async ({ page }) => {
  await page.goto('/evaluation')
  await expect(
    page.getByText('Results will be published after data lock on 9 December 2026.'),
  ).toBeVisible()
  await expect(page.getByRole('table')).toHaveCount(0)
  const main = await page.getByRole('main').innerText()
  // The plan of metrics may name a confidence level, but there must be no measured values:
  // no decimal numbers anywhere, and no chart.
  expect(main).not.toMatch(/\d\.\d/)
  await expect(page.getByRole('main').locator('svg, canvas, img:not(.art)')).toHaveCount(0) // painted scenes are decoration, not a chart
})

test('an unknown address shows the not-found page', async ({ page }) => {
  await page.goto('/no-such-page')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found')
})

test.describe('language', () => {
  test('switching to Bahasa Indonesia changes text, lang, and title, but not verdict names', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await page.getByRole('button', { name: 'Switch to Bahasa Indonesia' }).click()

    await expect(page.locator('html')).toHaveAttribute('lang', 'id')
    await expect(page).toHaveTitle('Periksa daftar pustaka · CekKutip')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Periksa referensi dengan percaya diri',
    )

    await page.getByRole('button', { name: 'Coba contoh' }).click()
    await expect(page.getByText('10 terdeteksi')).toBeVisible()
    await page.getByRole('button', { name: /^Periksa referensi/ }).click()
    await expect(page.getByText('10 dari 10 diperiksa')).toBeVisible()
    await expect(rows(page).nth(1).locator('.verdict')).toHaveText('Mismatch') // not translated
    await expect(rows(page).nth(1)).toContainText('tahunnya berbeda 2 tahun')
    await expect(rows(page).nth(4)).toContainText('Ini tampaknya berupa skripsi atau tesis')
    await expectNoAxeViolations(page)

    // The choice survives a reload.
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('lang', 'id')
    await page.getByRole('button', { name: 'Ganti ke English' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(checkButton(page)).toBeVisible()
  })

  test('the first visit follows the browser language', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'id-ID' })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'id')
    await context.close()
  })
})

for (const lang of ['English', 'Bahasa Indonesia'] as const) {
  for (const layout of ['wide', 'narrow'] as const) {
    test(`the diagram on How it works keeps every word inside its box (${lang}, ${layout})`, async ({
      page,
    }) => {
      await page.setViewportSize(
        layout === 'wide' ? { width: 1280, height: 800 } : { width: 375, height: 800 },
      )
      await page.goto('/how-it-works')
      if (lang === 'Bahasa Indonesia') {
        await page.getByRole('button', { name: 'Switch to Bahasa Indonesia' }).click()
      }
      const outside = await page.evaluate((which) => {
        const svg = document.querySelector(`.pipeline__svg--${which}`)
        const found: { text: string; right: number; limit: number }[] = []
        for (const g of svg?.querySelectorAll('g[transform]') ?? []) {
          const rect = g.querySelector('rect')
          if (!rect) continue
          const width = rect.getBBox().width
          for (const text of g.querySelectorAll('text')) {
            const box = text.getBBox()
            // A box edge, and a little air before it.
            if (box.x + box.width > width - 8) {
              found.push({
                text: text.textContent ?? '',
                right: box.x + box.width,
                limit: width - 8,
              })
            }
          }
        }
        return found
      }, layout)
      expect(outside).toEqual([])
    })
  }
}
