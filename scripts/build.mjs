import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { getProjectRoot, resolveEnv } from './env.mjs'

const modeArg = process.argv.find((arg) => arg.startsWith('--mode='))
const mode = modeArg?.slice('--mode='.length)
if (mode !== 'fixture' && mode !== 'prod') {
  console.error('用法：node scripts/build.mjs --mode=fixture | --mode=prod')
  process.exit(2)
}

const root = getProjectRoot()
const demoTarget = path.join(root, 'web', 'public', '_demo')
const demoSource = path.join(root, 'fixtures', 'media')
const env = resolveEnv()
const distDirectory = path.join(root, 'web', 'dist')

// Windows 上 Astro 的 .prerender 临时文件偶尔会被安全软件/文件索引短暂占用。
// 在每次构建前带重试移除旧产物，避免 rename/unlink EBUSY 污染正式构建。
if (fs.existsSync(distDirectory)) {
  fs.rmSync(distDirectory, { recursive: true, force: true, maxRetries: 12, retryDelay: 250 })
}

if (mode === 'prod') {
  if (fs.existsSync(demoTarget)) {
    fs.rmSync(demoTarget, { recursive: true, force: true })
  }
  console.log('[build:prod] 正在从仓库 content/ 与 web/public/media/ 构建正式网站...')
}

if (mode === 'fixture') {
  fs.mkdirSync(demoTarget, { recursive: true })
  for (const file of fs.readdirSync(demoSource)) {
    fs.copyFileSync(path.join(demoSource, file), path.join(demoTarget, file))
  }
  console.log('[build:fixture] 正在使用明确标记的「演示内容」fixture 构建（仅用于本地测试）...')
}

const buildEnv = {
  ...env,
  PORTFOLIO_DATA_MODE: mode,
}

const result = spawnSync('npm', ['run', 'build', '-w', 'web'], {
  cwd: root,
  env: buildEnv,
  stdio: 'inherit',
  shell: process.platform === 'win32',
})

if (result.status !== 0) {
  console.error(`[build:${mode}] Astro 构建失败，退出码 ${result.status}`)
  process.exit(result.status ?? 1)
}

const indexFile = path.join(root, 'web', 'dist', 'index.html')
if (!fs.existsSync(indexFile)) {
  console.error(`[build:${mode}] 未找到构建产物 ${indexFile}`)
  process.exit(1)
}

if (mode === 'fixture') {
  const html = fs.readFileSync(indexFile, 'utf8')
  if (!html.includes('演示内容')) {
    console.error('[build:fixture] 构建产物中缺少「演示内容」标识，已终止。')
    process.exit(1)
  }
}

console.log(`[build:${mode}] 构建成功：${path.join(root, 'web', 'dist')}`)
