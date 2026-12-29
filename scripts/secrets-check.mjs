import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { getProjectRoot } from './env.mjs'

const root = getProjectRoot()
const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.astro',
  '.sanity',
  '.cache',
  '.archive',
  'test-results',
  'playwright-report',
  '__pycache__',
])

const RULES = [
  {
    name: 'Bearer Token',
    re: /\bbearer\s+[A-Za-z0-9._~+/-]{24,}/gi,
  },
  {
    name: 'Netlify Build Hook URL',
    re: /https:\/\/api\.netlify\.com\/build_hooks\/[A-Za-z0-9]{16,}/gi,
  },
  {
    name: '写权限 Token 赋值',
    re: /\b(SANITY_AUTH_TOKEN|SANITY_API_WRITE_TOKEN|SANITY_API_READ_TOKEN|NETLIFY_AUTH_TOKEN|NETLIFY_SITE_ID|DEPLOY_HOOK)\s*[:=]\s*["']?[A-Za-z0-9._~+/-]{12,}/gi,
  },
  {
    // 要求带 - 或 _ 分隔符，避免把 skipCrossDatasetReferenceValidation 等标识符误判为密钥
    name: '疑似 OpenAI 风格密钥',
    re: /\bsk[-_](?:proj[-_]|svcacct[-_])?[A-Za-z0-9_-]{20,}\b/g,
  },
]

// .env.example 允许的非秘密公开变量与占位值规则；任何写权限或凭据变量一律禁止
const ENV_EXAMPLE_ALLOWED = {
  BASE_PATH: (value) => value === '' || /^\/[A-Za-z0-9._/-]*\/$/.test(value),
  PUBLIC_SITE_URL: (value) => value === '' || /^https:\/\/[^\s]+$/i.test(value),
}

const WRITE_TOKEN_KEY_RE =
  /(TOKEN|SECRET|PASSWORD|BUILD_HOOK|API_KEY|PRIVATE_KEY|CLIENT_SECRET|DEPLOY_HOOK)/i

function checkEnvExample() {
  const file = path.join(root, '.env.example')
  if (!fs.existsSync(file)) return [{ file: '.env.example', rule: '缺少 .env.example' }]
  const findings = []
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/)
  for (const [index, rawLine] of lines.entries()) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const match = /^([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/.exec(line)
    if (!match) {
      findings.push({ file: '.env.example', rule: `第 ${index + 1} 行不是合法的 KEY=VALUE 占位符` })
      continue
    }
    const [, key, value] = match
    const trimmed = value.trim()
    const validator = ENV_EXAMPLE_ALLOWED[key]
    if (!validator) {
      findings.push({
        file: '.env.example',
        rule: `第 ${index + 1} 行包含未允许的变量 ${key}${WRITE_TOKEN_KEY_RE.test(key) ? '（疑似凭据变量）' : ''}`,
      })
    } else if (!validator(trimmed)) {
      findings.push({
        file: '.env.example',
        rule: `第 ${index + 1} 行 ${key} 的值不是允许的公开占位符`,
      })
    }
  }
  return findings
}

function collectFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) collectFiles(path.join(dir, entry.name), out)
    } else if (entry.isFile()) {
      out.push(path.join(dir, entry.name))
    }
  }
  return out
}

function gitTrackedFiles() {
  const result = spawnSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' })
  if (result.status !== 0) return null
  return result.stdout
    .split(/\r?\n/)
    .filter(Boolean)
    .map((file) => path.join(root, file))
    .filter((file) => fs.existsSync(file) && fs.statSync(file).isFile())
}

const distFiles = collectFiles(path.join(root, 'web', 'dist'))
const trackedResult = gitTrackedFiles()
const tracked = trackedResult && trackedResult.length > 0 ? trackedResult : null
// 未初始化 Git 或尚未提交时扫描源码目录作为等价检查；已有跟踪文件时严格扫描 Git 跟踪文件
// 排除 web/dist（它由 distFiles 单独扫描）
const excludedDirs = [path.join(root, 'web', 'dist')]
const sourceFiles =
  tracked ??
  collectFiles(root).filter((file) => !excludedDirs.some((dir) => file.startsWith(dir)))
const files = [...new Set([...sourceFiles, ...distFiles])]

const findings = checkEnvExample()
for (const file of files) {
  const relative = path.relative(root, file)
  if (relative === 'package-lock.json') continue
  const buffer = fs.readFileSync(file)
  // 跳过二进制文件
  if (buffer.includes(0)) continue
  const text = buffer.toString('utf8')
  for (const rule of RULES) {
    rule.re.lastIndex = 0
    if (rule.re.test(text)) {
      findings.push({ file: relative, rule: rule.name })
    }
  }
}

if (findings.length > 0) {
  console.error('[secrets:check] 发现疑似真实凭据（已隐藏具体内容）：')
  for (const finding of findings) {
    console.error(`  - ${finding.file}: ${finding.rule}`)
  }
  console.error('请立即移除凭据、轮换密钥，并确认 .env、.env.* 已被 .gitignore 排除。')
  process.exit(1)
}

console.log(`[secrets:check] 通过：已扫描 ${files.length} 个文件（${tracked ? 'Git 跟踪文件' : '全量源码文件'} + web/dist 构建产物）并按公开变量白名单校验 .env.example，未发现已知真实 Token、Bearer Token 或写权限凭据。`)
