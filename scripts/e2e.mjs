import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { getProjectRoot, resolveEnv } from './env.mjs'

const root = getProjectRoot()
const env = {
  ...resolveEnv(),
  PORTFOLIO_DATA_MODE: 'fixture',
  PLAYWRIGHT_BROWSERS_PATH:
    process.env.PLAYWRIGHT_BROWSERS_PATH || 'D:/WorkBuddyHome/.cache/ms-playwright',
}

// 先以明确标记的 fixture 完成生产构建，再实际启动静态站点进行 E2E
const fixtureBuild = spawnSync('npm', ['run', 'build:fixture'], {
  cwd: root,
  env,
  stdio: 'inherit',
  shell: process.platform === 'win32',
})
if (fixtureBuild.status !== 0) process.exit(fixtureBuild.status ?? 1)

const astroBin = path.join(root, 'node_modules', 'astro', 'bin', 'astro.mjs')
if (!fs.existsSync(astroBin)) {
  console.error('[e2e] 未找到 Astro 可执行文件，请先运行 npm install')
  process.exit(1)
}

// 直接启动 Astro 预览进程，避免 npm 包装进程残留占用端口
const server = spawn(process.execPath, [astroBin, 'preview', '--host', '127.0.0.1', '--port', '4321'], {
  cwd: path.join(root, 'web'),
  env,
  stdio: ['ignore', 'pipe', 'pipe'],
})

server.stdout.on('data', (chunk) => process.stdout.write(`[preview] ${chunk}`))
server.stderr.on('data', (chunk) => process.stderr.write(`[preview] ${chunk}`))

async function waitForServer() {
  const deadline = Date.now() + 30_000
  while (Date.now() < deadline) {
    try {
      const response = await fetch('http://127.0.0.1:4321/')
      if (response.ok) return true
    } catch {
      // 服务尚未就绪
    }
    await new Promise((resolve) => setTimeout(resolve, 300))
  }
  return false
}

let exitCode = 1
try {
  const ready = await waitForServer()
  if (!ready) throw new Error('预览服务在 30 秒内未就绪：http://127.0.0.1:4321/')
  console.log('[e2e] 站点已启动：http://127.0.0.1:4321/，开始 Playwright 测试...')
  const result = spawnSync('npx', ['playwright', 'test', '--config', path.join(root, 'e2e', 'playwright.config.ts')], {
    cwd: root,
    env,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  })
  exitCode = result.status ?? 1
} catch (error) {
  console.error('[e2e]', error instanceof Error ? error.message : String(error))
} finally {
  if (!server.killed) server.kill('SIGTERM')
}

process.exit(exitCode)
