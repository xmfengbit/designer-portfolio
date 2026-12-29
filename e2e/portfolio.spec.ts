import { expect, test, type Page } from '@playwright/test'

function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`)
  })
  return errors
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    bodyScrollWidth: document.body.scrollWidth,
  }))
  expect(
    metrics.scrollWidth,
    `页面级横向溢出：scrollWidth=${metrics.scrollWidth}, viewport=${metrics.innerWidth}`,
  ).toBeLessThanOrEqual(metrics.innerWidth + 1)
  expect(metrics.bodyScrollWidth).toBeLessThanOrEqual(metrics.innerWidth + 1)
}

test('首页可访问、无横向滚动、无未处理错误', async ({ page }) => {
  const errors = collectErrors(page)
  const response = await page.goto('/')
  expect(response?.status()).toBe(200)
  await expect(page.getByRole('heading', { name: '演示设计师', level: 1 })).toBeVisible()
  await expect(page.getByText('演示内容', { exact: false }).first()).toBeVisible()
  await expectNoHorizontalOverflow(page)
  expect(errors).toEqual([])
})

test('作品列表与详情页可访问且内容来自数据', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/works/')
  await expect(page.getByRole('heading', { name: '全部作品', level: 1 })).toBeVisible()
  await expect(page.getByRole('link', { name: '查看作品：演示作品一：网格构成' })).toBeVisible()
  await expectNoHorizontalOverflow(page)

  await page.getByRole('link', { name: '查看作品：演示作品一：网格构成' }).click()
  await expect(page).toHaveURL(/\/works\/demo-grid-composition\/?$/)
  await expect(page.getByRole('heading', { name: /演示作品一/ })).toBeVisible()
  await expect(page.getByText('这是演示作品的项目介绍第一段')).toBeVisible()
  await expectNoHorizontalOverflow(page)
  expect(errors).toEqual([])
})

test('图片、GIF 与视频元素能够渲染', async ({ page }) => {
  await page.goto('/works/demo-grid-composition/')
  const gif = page.locator('img[data-media-kind="gif"]').first()
  await gif.scrollIntoViewIfNeeded()
  await expect(gif).toBeVisible()
  await expect(gif).toHaveAttribute('src', /\.gif$/)
  await expect
    .poll(async () =>
      gif.evaluate((el: HTMLImageElement) => ({
        complete: el.complete,
        naturalWidth: el.naturalWidth,
      })),
    )
    .toMatchObject({ complete: true })

  const gifInfo = await gif.evaluate((el: HTMLImageElement) => el.naturalWidth)
  expect(gifInfo).toBeGreaterThan(0)

  const video = page.locator('video[data-portfolio-video]').first()
  await video.scrollIntoViewIfNeeded()
  await expect(video).toBeVisible()
  await expect(video).toHaveAttribute('muted', '')
  await expect(video).toHaveAttribute('playsinline', '')
  await expect(video).toHaveAttribute('preload', 'metadata')
  await expect(video.locator('source[type="video/mp4"]')).toHaveCount(1)
  await expect(page.getByRole('button', { name: /播放视频/ }).first()).toBeVisible()
})

test('手机导航可用', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'desktop-1440') test.skip()
  await page.goto('/')
  const toggle = page.locator('[data-nav-toggle]')
  await expect(toggle).toBeVisible()
  await toggle.click()
  await expect(page.locator('[data-site-nav]')).toBeVisible()
  await page.locator('[data-site-nav]').getByRole('link', { name: '作品' }).click()
  await expect(page).toHaveURL(/\/works\/?$/)
  await expectNoHorizontalOverflow(page)
})

test('画廊可键盘打开与关闭并管理焦点', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'desktop-1440') test.skip()
  await page.goto('/')
  const trigger = page.locator('[data-lightbox-trigger]').first()
  await trigger.scrollIntoViewIfNeeded()
  await trigger.focus()
  await page.keyboard.press('Enter')
  const dialog = page.locator('dialog[data-lightbox]')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: '关闭大图查看' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('采用 Pages CMS 内容结构的七种首页版块均成功渲染', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: '演示设计师', level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: '作品选集', level: 2 })).toBeVisible()
  await expect(page.getByRole('heading', { name: '演示画廊', level: 2 })).toBeVisible()
  await expect(page.getByRole('heading', { name: '演示媒体展示', level: 2 })).toBeVisible()
  await expect(page.getByRole('heading', { name: '演示文字版块', level: 2 })).toBeVisible()
  await expect(page.getByRole('heading', { name: '演示关于我', level: 2 })).toBeVisible()
  await expect(page.getByRole('heading', { name: '演示联系方式', level: 2 })).toBeVisible()
})

test('仅 GIF 加载失败时只在 GIF 自己的容器显示可恢复回退（含初始化前已失败竞态）', async ({ page }) => {
  await page.route('**/_demo/demo-loop.gif', (route) => route.abort())
  // 将图片改为即时加载，确保 GIF 在 HTML 解析阶段就发起并失败
  await page.route('**/works/demo-grid-composition/', async (route) => {
    const response = await route.fetch()
    const body = (await response.text()).replace(/loading="lazy"/g, 'loading="eager"')
    await route.fulfill({ response, body })
  })
  // 延迟站点脚本，使 GIF 的 error 先发生、随后才执行 initMediaFallback 的状态检查
  await page.route('**/_astro/BaseLayout.astro_astro_type_script_index_0_lang.*.js', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 600))
    await route.continue()
  })

  await page.goto('/works/demo-grid-composition/', { waitUntil: 'domcontentloaded' })
  const gifFrame = page.locator('[data-media-frame][data-media-key="work1-gif"]')
  const videoFrame = page.locator('[data-media-frame][data-media-key="work1-video"]')
  await gifFrame.scrollIntoViewIfNeeded()

  await expect(gifFrame.locator('.media-fallback')).toBeVisible()
  await expect(gifFrame.getByText('素材加载失败', { exact: false })).toBeVisible()
  await expect(gifFrame.getByRole('button', { name: '重新加载' })).toBeVisible()
  await expect(videoFrame.locator('video[data-portfolio-video]')).toBeVisible()
  await expect(videoFrame.locator('.media-fallback')).toHaveCount(0)
  await expect(page.locator('.media-fallback')).toHaveCount(1)
})

test('仅 MP4 视频加载失败时只在视频自己的容器显示可恢复回退', async ({ page }) => {
  await page.route('**/_demo/demo-clip.mp4', (route) => route.abort())
  await page.goto('/works/demo-grid-composition/')
  const videoFrame = page.locator('[data-media-frame][data-media-key="work1-video"]')
  const gifFrame = page.locator('[data-media-frame][data-media-key="work1-gif"]')
  await videoFrame.scrollIntoViewIfNeeded()

  await expect(videoFrame.locator('.media-fallback')).toBeVisible()
  await expect(videoFrame.getByText('素材加载失败', { exact: false })).toBeVisible()
  await expect(videoFrame.getByRole('button', { name: '重新加载' })).toBeVisible()
  await expect(videoFrame.locator('video')).toHaveCount(0)
  await expect(page.locator('[data-video-control]')).toHaveCount(0)
  await expect(gifFrame.locator('img[data-media-kind="gif"]')).toBeVisible()
  await expect(gifFrame.locator('.media-fallback')).toHaveCount(0)
  await expect(page.locator('.media-fallback')).toHaveCount(1)
})

test('prefers-reduced-motion 下没有强制位移动画', async ({ page }, testInfo) => {
  if (testInfo.project.name !== 'reduced-motion') test.skip()
  await page.goto('/')
  const state = await page.evaluate(() => ({
    reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    htmlMotionClass: document.documentElement.classList.contains('js-motion'),
    scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
    cardTransition: getComputedStyle(document.querySelector('.work-card')!).transitionDuration,
  }))
  expect(state.reduced).toBe(true)
  expect(state.htmlMotionClass).toBe(false)
  expect(state.scrollBehavior).toBe('auto')
  expect(parseFloat(state.cardTransition)).toBeLessThanOrEqual(0.001)
})

test('不存在的页面返回明确 404', async ({ page }) => {
  const errors = collectErrors(page)
  const response = await page.goto('/works/this-work-does-not-exist/')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { name: '这个页面不存在' })).toBeVisible()
  await expectNoHorizontalOverflow(page)
  // 404 页面本身的 HTTP 404 资源日志属于预期，其余控制台/脚本错误不允许出现
  expect(errors.filter((message) => !message.includes('404 (Not Found)'))).toEqual([])
})
