const rawBase = import.meta.env.BASE_URL || '/'
const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`

/** 将站内绝对路径转换为当前部署 base 下的 URL。 */
export function withBase(path = '/'): string {
  if (!path) return normalizedBase
  if (/^(?:[a-z]+:)?\/\//i.test(path) || /^(?:mailto|tel):/i.test(path)) return path

  const cleanPath = path.replace(/^\/+/, '')
  return cleanPath ? `${normalizedBase}${cleanPath}` : normalizedBase
}
