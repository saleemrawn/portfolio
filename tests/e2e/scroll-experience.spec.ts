import { expect, test } from '@playwright/test'
import { cv } from '../helpers/cv'
import { goToProject, goToSection, waitForScrollReady } from './scroll-helpers'

const enabledSectionIds = cv.sections.filter(section => section.enabled).map(section => section.id)
const sectionAfterProjects = enabledSectionIds[enabledSectionIds.indexOf('projects') + 1]

test.describe('section-driven experience', () => {
  test('section progress follows actual document scrolling', async ({ page }) => {
    await page.goto('./')
    await waitForScrollReady(page)
    await goToSection(page, 'about')

    const section = page.locator('#about')
    const before = await section.evaluate(element => Number(element.style.getPropertyValue('--section-progress')))
    const scrollBefore = await page.evaluate(() => window.scrollY)
    await page.evaluate(() => window.scrollBy({ top: window.innerHeight * 0.4, behavior: 'instant' }))

    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(scrollBefore + 100)
    await expect.poll(() => section.evaluate(element => Number(element.style.getPropertyValue('--section-progress')))).toBeGreaterThan(before)
    await expect(page.locator('#main #about')).toHaveCount(1)
    await expect(page.locator('html')).not.toHaveClass(/\bscreen-mode\b/)
  })

  test('section titles finish revealing wherever scrolling stops', async ({ page }) => {
    await page.goto('./')
    await waitForScrollReady(page)

    const title = page.locator('#about-title')
    const lastChar = page.locator('#about [data-title] .char').last()
    const isSettled = () => lastChar.evaluate(element => new DOMMatrix(getComputedStyle(element).transform).isIdentity)
    const scrollTitleTo = (fraction: number) => title.evaluate((element, viewportFraction) => {
      const top = element.getBoundingClientRect().top + window.scrollY - window.innerHeight * viewportFraction
      window.scrollTo({ top, behavior: 'instant' })
    }, fraction)

    // Stop with the title low in the viewport, where a scrubbed reveal would be half-masked.
    await scrollTitleTo(0.85)
    await expect.poll(isSettled).toBe(true)

    // Scrolling back below the trigger must not hide it again.
    await scrollTitleTo(1.05)
    await expect.poll(() => title.evaluate(element => element.getBoundingClientRect().top > window.innerHeight)).toBe(true)
    await page.waitForTimeout(500)
    expect(await isSettled()).toBe(true)
  })

  test('desktop exhibition advances horizontally without trapping the next section', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Touch viewports use the stacked project document')
    test.skip(!cv.site.features.projectExhibition, 'Project exhibition is disabled in cv.json')
    await page.goto('./')
    await waitForScrollReady(page)
    await expect(page.locator('[data-project-exhibition]')).toHaveAttribute('data-project-scroll', 'true')
    await goToProject(page, 1)

    const first = page.locator('#project-1')
    const before = await first.evaluate(element => element.getBoundingClientRect().left)
    const scrollBefore = await page.evaluate(() => window.scrollY)
    await page.mouse.wheel(0, 650)

    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(scrollBefore + 300)
    await expect.poll(() => first.evaluate(element => element.getBoundingClientRect().left)).toBeLessThan(before - 150)
    await goToSection(page, sectionAfterProjects)
    await expect(page.locator(`#${sectionAfterProjects}-title`)).toBeInViewport()
  })

  test('project deep links reveal the requested case on load and reload', async ({ page }) => {
    await page.goto('./#project-3')
    await waitForScrollReady(page)
    await expect(page).toHaveURL(/#project-3$/)
    await expect(page.locator('#project-title-3')).toBeInViewport()
    await expect(page.locator('html')).toHaveAttribute('data-active-section', 'projects')

    await page.reload()
    await waitForScrollReady(page)
    await expect(page).toHaveURL(/#project-3$/)
    await expect(page.locator('#project-title-3')).toBeInViewport()
  })

  test('slow fonts do not block deep links or replay them after navigation', async ({ page }) => {
    let releaseFonts!: () => void
    const pendingFonts = new Promise<void>((resolve) => {
      releaseFonts = resolve
    })
    await page.route(/\.(?:woff2?|ttf)(?:\?|$)/, async (route) => {
      await pendingFonts
      await route.continue()
    })
    try {
      await page.goto('./#project-3', { waitUntil: 'domcontentloaded' })
      if (cv.site.loader.enabled)
        await page.locator('[data-loader-skip]').click()
      await waitForScrollReady(page)
      await expect(page).toHaveURL(/#project-3$/)
      await expect(page.locator('#project-title-3')).toBeInViewport()

      await goToSection(page, 'contact')
      releaseFonts()
      await page.waitForLoadState('load')
      await page.evaluate(() => document.fonts.ready.then(() => {}))
      await expect(page).toHaveURL(/#contact$/)
      await expect(page.locator('#contact-title')).toBeInViewport()
      await expect(page.locator('html')).toHaveAttribute('data-active-section', 'contact')
    }
    finally {
      releaseFonts()
    }
  })

  test('keyboard focus brings the next horizontal case into view', async ({ page, isMobile }) => {
    test.skip(isMobile, 'The horizontal keyboard bridge is desktop-only')
    test.skip(!cv.site.features.projectExhibition, 'Project exhibition is disabled in cv.json')
    await page.goto('./')
    await waitForScrollReady(page)
    await goToProject(page, 1)
    await page.locator('#project-1 a, #project-1 button').last().focus()
    await page.keyboard.press('Tab')

    const nextLink = page.locator('#project-2 a').first()
    await expect(nextLink).toBeFocused()
    await expect(nextLink).toBeInViewport()
    await expect(page.locator('[data-project-exhibition]')).toHaveAttribute('data-active-project', 'project-2')
    await expect(page.locator('[data-project-current]')).toHaveText('02')
  })

  test('case files browse with arrow keys and return focus to the document', async ({ page }) => {
    test.skip(!cv.site.features.caseFiles, 'Case files are disabled in cv.json')
    await page.goto('./')
    await waitForScrollReady(page)
    await goToProject(page, 2)
    const trigger = page.locator('#project-2 [data-case-open]')
    await trigger.click()

    const dialog = page.locator('#projectCase')
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('[data-case-panel]:visible')).toHaveAttribute('data-case-index', '1')
    await page.keyboard.press('ArrowRight')
    await expect(dialog.locator('[data-case-panel]:visible')).toHaveAttribute('data-case-index', '2')
    await expect(dialog.locator('#case-title-3')).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(dialog.locator('[data-case-panel]:visible')).toHaveAttribute('data-case-index', '1')

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
    await expect(page.locator('#main #project-2')).toHaveCount(1)
  })

  test('blueprint mode toggles with G and closes with Escape', async ({ page, isMobile }) => {
    test.skip(!cv.site.features.blueprint, 'Blueprint mode is disabled in cv.json')
    test.skip(isMobile, 'The spec overlay is desktop-only')
    await page.goto('./')
    await waitForScrollReady(page)

    await page.keyboard.press('g')
    await expect(page.locator('[data-blueprint-panel]')).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(page.locator('html')).not.toHaveClass(/blueprint/)
    await expect(page.locator('[data-blueprint-panel]')).toBeHidden()
  })

  test('poster studio opens, reprints, downloads SVG and restores focus', async ({ page }) => {
    test.skip(!cv.site.features.posterStudio, 'Poster studio is disabled in cv.json')
    await page.goto('./')
    await waitForScrollReady(page)
    await goToSection(page, 'contact')

    const trigger = page.locator('[data-poster-open]')
    await trigger.click()
    const dialog = page.locator('#posterStudio')
    await expect(dialog).toBeVisible()
    const poster = dialog.locator('[data-poster-canvas] svg')
    await expect(poster).toBeVisible()
    const before = await poster.innerHTML()

    await dialog.locator('[data-poster-reprint]').click()
    await expect.poll(async () => poster.innerHTML()).not.toBe(before)

    const downloadPromise = page.waitForEvent('download')
    await dialog.locator('[data-poster-svg]').click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toMatch(/\.svg$/)
    expect(await download.failure()).toBeNull()

    await dialog.locator('[data-poster-close]').click()
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  })
})
