import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { cvBasics, uiText } from '../helpers/cv'

test.describe('not found page', () => {
  test('unknown URLs return a 404 that stays out of search results and links home', async ({ page, baseURL }) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    const response = await page.goto('./missing-page')

    expect(response?.status()).toBe(404)
    await expect(page).toHaveTitle(`${uiText('notFound.title')} | ${cvBasics.name}`)
    await expect(page.locator('h1')).toHaveText(uiText('notFound.title'))
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(page.locator('link[rel="canonical"], script[type="application/ld+json"]')).toHaveCount(0)
    expect(await page.locator('.not-found').evaluate(element => element.getBoundingClientRect().top)).toBe(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    expect(errors).toEqual([])

    await page.getByRole('link', {
      name: uiText('notFound.home'),
    }).click()
    await expect(page).toHaveURL(baseURL!)
    await expect(page.locator('#hero-title')).toBeVisible()
  })

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`has no accessibility violations in ${colorScheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme })
      await page.goto('./missing-page')
      const results = await new AxeBuilder({ page }).analyze()
      expect(results.violations).toEqual([])
    })
  }
})
