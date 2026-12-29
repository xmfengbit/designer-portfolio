import { defineConfig, devices } from '@playwright/test'

const browser = { ...devices['Desktop Chrome'], channel: 'chromium' as const }

export default defineConfig({
  testDir: '.',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4321',
    // 使用完整 Chromium（npx playwright install chromium 安装），不依赖单独的 headless-shell 包
    channel: 'chromium',
    trace: 'off',
    screenshot: 'off',
  },
  projects: [
    {
      name: 'mobile-390',
      use: { ...browser, viewport: { width: 390, height: 844 } },
      testMatch: 'portfolio.spec.ts',
    },
    {
      name: 'desktop-1440',
      use: { ...browser, viewport: { width: 1440, height: 900 } },
      testMatch: 'portfolio.spec.ts',
    },
    {
      name: 'reduced-motion',
      use: {
        ...browser,
        viewport: { width: 390, height: 844 },
        reducedMotion: 'reduce',
      },
      testMatch: 'portfolio.spec.ts',
    },
    {
      name: 'mobile-360',
      use: { ...browser, viewport: { width: 360, height: 780 } },
      testMatch: 'viewport.spec.ts',
    },
    {
      name: 'tablet-768',
      use: { ...browser, viewport: { width: 768, height: 1024 } },
      testMatch: 'viewport.spec.ts',
    },
    {
      name: 'laptop-1024',
      use: { ...browser, viewport: { width: 1024, height: 768 } },
      testMatch: 'viewport.spec.ts',
    },
  ],
})
