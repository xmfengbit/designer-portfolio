import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/** 读取根目录 .env.local（仅本地使用，严禁提交），返回键值对；不会打印任何值。 */
export function loadLocalEnv() {
  const file = path.join(root, '.env.local')
  const values = {}
  if (!fs.existsSync(file)) return values
  const text = fs.readFileSync(file, 'utf8')
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const index = line.indexOf('=')
    if (index < 0) continue
    const key = line.slice(0, index).trim()
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue
    const value = line.slice(index + 1).trim().replace(/^["']|["']$/g, '')
    values[key] = value
  }
  return values
}

export function resolveEnv() {
  return { ...loadLocalEnv(), ...process.env }
}

export function getProjectRoot() {
  return root
}

