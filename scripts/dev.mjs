import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { getProjectRoot, resolveEnv } from './env.mjs'

const root = getProjectRoot()
const env = resolveEnv()
const useFixture = process.argv.includes('--fixture') || env.PORTFOLIO_DATA_MODE === 'fixture'
const mode = useFixture ? 'fixture' : 'local'

if (mode === 'fixture') {
  const demoTarget = path.join(root, 'web', 'public', '_demo')
  const demoSource = path.join(root, 'fixtures', 'media')
  fs.mkdirSync(demoTarget, { recursive: true })
  for (const file of fs.readdirSync(demoSource)) {
    fs.copyFileSync(path.join(demoSource, file), path.join(demoTarget, file))
  }
  console.log('[dev] 公开网站使用「演示内容」fixture 模式。')
} else {
  console.log('[dev] 公开网站读取仓库 content/ 与 web/public/media/ 中的正式内容。')
}

const childEnv = { ...env, PORTFOLIO_DATA_MODE: mode }
const children = []

function start(name, script, args, cwd) {
  const child = spawn(process.execPath, [script, ...args], {
    cwd,
    env: childEnv,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  children.push(child)
  const prefix = `[${name}] `
  for (const stream of [child.stdout, child.stderr]) {
    stream.on('data', (chunk) => {
      const lines = String(chunk).split(/\r?\n/).filter(Boolean)
      for (const line of lines) console.log(prefix + line)
    })
  }
  child.on('exit', (code) => console.log(`${prefix}进程退出，退出码 ${code}`))
  return child
}

console.log('[dev] 公开网站：http://127.0.0.1:4321/')
console.log('[dev] 内容后台：部署后通过 Pages CMS 登录 GitHub 编辑')

start(
  'web',
  path.join(root, 'node_modules', 'astro', 'bin', 'astro.mjs'),
  ['dev', '--host', '127.0.0.1', '--port', '4321'],
  path.join(root, 'web'),
)

function shutdown() {
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM')
  }
  process.exit(0)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
