import { expect, test } from '@playwright/test'

const PAGES = ['/', '/works/', '/works/demo-grid-composition/', '/about/', '/not-found-check/']

for (const path of PAGES) {
  test(`${path} 在当前视口无横向滚动、无溢出媒体或不可用按钮`, async ({ page }) => {
    const pageErrors: string[] = []
    page.on('pageerror', (error) => pageErrors.push(error.message))
    await page.goto(path)

    const metrics = await page.evaluate(() => {
      const width = window.innerWidth
      const overflowing = Array.from(
        document.querySelectorAll('img, video, button, a:not(.skip-link)'),
      ).filter(
        (element) => {
          const rect = element.getBoundingClientRect()
          return rect.width > 0 && (rect.right > width + 2 || rect.left < -2)
        },
      )
      return {
        width,
        scrollWidth: document.documentElement.scrollWidth,
        bodyScrollWidth: document.body.scrollWidth,
        overflowingCount: overflowing.length,
        overflowingTags: overflowing.slice(0, 3).map((el) => el.tagName),
      }
    })

    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.width + 1)
    expect(metrics.bodyScrollWidth).toBeLessThanOrEqual(metrics.width + 1)
    expect(metrics.overflowingCount, `溢出元素：${metrics.overflowingTags.join(', ')}`).toBe(0)
    expect(pageErrors).toEqual([])
  })
}

test('当前视口下主要按钮可点击', async ({ page }) => {
  await page.goto('/')
  const firstButton = page.locator('a.btn').first()
  await expect(firstButton).toBeVisible()
  await firstButton.click()
  await expect(page).toHaveURL(/\/works\/$/)
})
