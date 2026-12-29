import type { ImageRef, ResolvedImage } from './types'
import { withBase } from './paths'

/** 内容配置仅用于保持转换函数签名稳定，本地构建不需要任何第三方凭据。 */
export interface ContentConfig {
  projectId?: string
  dataset?: string
}

export function resolveImage(
  image: ImageRef | null | undefined,
  _config: ContentConfig,
  fallbackAlt = '',
): ResolvedImage | null {
  if (!image?.fixtureSrc) return null
  const width = image.fixtureWidth ?? undefined
  const height = image.fixtureHeight ?? undefined
  return {
    src: withBase(image.fixtureSrc),
    alt: (image.alt ?? '').trim() || fallbackAlt.trim(),
    width,
    height,
    aspectRatio: width && height ? `${width} / ${height}` : undefined,
  }
}
