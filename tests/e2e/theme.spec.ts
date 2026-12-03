import { expect, test } from '@playwright/test'
import { uiText } from '../helpers/cv'
import { waitForScrollReady } from './scroll-helpers'

test.describe('theme controls', () => {
  test('theme switch toggles dark mode and persists after reload', async ({ page }) => {
    await page.goto('./')
    await waitForScrollReady(page)

    const html = page.locator('html')
    await expect(html).not.toHaveClass(/\bdark\b/)

    await page.locator('#themeSwitch').click()

    await expect(html).toHaveClass(/\bdark\b/)
    await expect(page.locator('#themeSwitch')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('#themeSwitch')).toHaveAccessibleName(uiText('theme.lightLabel'))
    await expect.poll(() => page.evaluate(() => localStorage.getItem('theme'))).toBe('dark')

    await page.reload()

    await expect(html).toHaveClass(/\bdark\b/)
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('dark')
  })

  test('reducing motion ends an in-progress theme transition', async ({ page }) => {
    await page.goto('./')
    await waitForScrollReady(page)
    test.skip(!await page.evaluate(() => typeof document.startViewTransition === 'function'), 'The browser does not provide View Transitions')
    await page.locator('#themeSwitch').click()
    await page.waitForFunction(() => document.getAnimations().some(animation =>
      (animation.effect as KeyframeEffect | null)?.pseudoElement?.startsWith('::view-transition'),
    ))
    // Wrapped so evaluateHandle returns before the change fires.
    const reduced = await page.evaluateHandle(() => ({
      change: new Promise<void>((resolve) => {
        window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => resolve(), { once: true })
      }),
    }))
    await page.emulateMedia({ reducedMotion: 'reduce' })

    await expect(page.locator('html')).toHaveClass(/\bdark\b/)
    // The theme's own listener was registered first, so one task after the
    // change event its skipped transition has settled. A transition left to
    // run would still be animating, whatever the machine's speed.
    const lingering = await reduced.evaluate(async ({ change }) => {
      await change
      await new Promise(resolve => setTimeout(resolve))
      return document.getAnimations().some(animation =>
        (animation.effect as KeyframeEffect | null)?.pseudoElement?.startsWith('::view-transition'),
      )
    })
    expect(lingering).toBe(false)
    await expect(page.locator('#themeSwitch')).toHaveAttribute('aria-pressed', 'true')
  })

  test('blocked storage does not break theme controls or accessible state', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(() => {
      Storage.prototype.getItem = () => {
        throw new DOMException('Storage is blocked', 'SecurityError')
      }
      Storage.prototype.setItem = () => {
        throw new DOMException('Storage is blocked', 'SecurityError')
      }
    })
    await page.goto('./')
    await waitForScrollReady(page)
    await page.locator('#themeSwitch').click()
    await expect(page.locator('html')).toHaveClass(/\bdark\b/)
    await expect(page.locator('#themeSwitch')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('#themeSwitch')).toHaveAccessibleName(uiText('theme.lightLabel'))

    await page.locator('#themeSwitch').click()
    await expect(page.locator('html')).not.toHaveClass(/\bdark\b/)
    await expect(page.locator('#themeSwitch')).toHaveAttribute('aria-pressed', 'false')
    expect(errors).toEqual([])
  })

  test('follows repeated system changes until the user chooses a mode', async ({ page }) => {
    await page.goto('./')
    await waitForScrollReady(page)
    const html = page.locator('html')
    await expect(html).not.toHaveClass(/\bdark\b/)
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect(html).toHaveClass(/\bdark\b/)
    await expect(page.locator('#themeSwitch')).toHaveAttribute('aria-pressed', 'true')
    await page.emulateMedia({ colorScheme: 'light' })
    await expect(html).not.toHaveClass(/\bdark\b/)

    await page.locator('#themeSwitch').click()
    await expect(html).toHaveClass(/\bdark\b/)
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.emulateMedia({ colorScheme: 'light' })
    await expect(html).toHaveClass(/\bdark\b/)
    await expect(page.locator('#themeSwitch')).toHaveAccessibleName(uiText('theme.lightLabel'))
  })
})
