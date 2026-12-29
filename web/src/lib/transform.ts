import { resolveImage, type ContentConfig } from './media'
import { withBase } from './paths'
import type {
  HomePageRaw,
  LayoutOption,
  MediaItemRaw,
  MediaLayout,
  ResolvedMedia,
  SafeLink,
  Section,
  SectionRaw,
  SectionType,
  SiteSettings,
  SiteSettingsRaw,
  Work,
  WorkRaw,
} from './types'

export const SECTION_TYPES: SectionType[] = [
  'hero',
  'featuredWorks',
  'gallery',
  'mediaFeature',
  'textBlock',
  'about',
  'contact',
]

export function mapSectionType(rawType: string | null | undefined): SectionType | null {
  if (!rawType) return null
  if (SECTION_TYPES.includes(rawType as SectionType)) return rawType as SectionType
  return null
}

export const LAYOUT_OPTIONS: LayoutOption[] = [
  'full',
  'container',
  'two-col',
  'three-col',
  'split',
  'centered',
]

export const MEDIA_LAYOUT_OPTIONS: MediaLayout[] = [
  'full',
  'container',
  'centered',
  'narrow',
]

export const FALLBACK_TEXT = {
  noSiteName: '未命名设计师',
  missingMedia: '素材暂不可用，请联系设计师重新上传。',
  missingGif: 'GIF 动效暂不可用，请联系设计师重新上传。',
  unsupportedVideo: '视频暂不可用或格式不受支持（仅支持 MP4 / WebM）。',
  missingVideo: '视频尚未上传或文件已失效。',
  emptyWorks: '还没有公开发布的作品，请稍后再来看看。',
  emptySections: '首页还没有添加版块，请在后台「首页设置」中新增并发布版块。',
  emptyFeatured: '暂未选择要展示的作品。',
}

export function slugify(input: string, fallback = ''): string {
  const base = input
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 80)
    .replace(/-+$/g, '')

  if (base) return base
  const cleanFallback = (fallback || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '')
  return cleanFallback || 'work'
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
}

export function sanitizeExternalUrl(raw: string | null | undefined): SafeLink {
  const value = (raw ?? '').trim()
  if (!value) return { href: null, safe: false, external: false, rel: '', target: undefined }
  // 仅允许显式 http/https 协议，阻止 javascript:/data:/vbscript: 与协议相对 URL
  if (!/^https?:\/\/[^\s]+$/i.test(value)) {
    return { href: null, safe: false, external: false, rel: '', target: undefined }
  }
  try {
    const parsed = new URL(value)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { href: null, safe: false, external: false, rel: '', target: undefined }
    }
    return {
      href: parsed.toString(),
      safe: true,
      external: true,
      rel: 'noopener noreferrer nofollow',
      target: '_blank',
    }
  } catch {
    return { href: null, safe: false, external: false, rel: '', target: undefined }
  }
}

export function sanitizeEmail(raw: string | null | undefined): string | null {
  const value = (raw ?? '').trim()
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(value)) return null
  return `mailto:${encodeURIComponent(value).replace(/%40/g, '@')}`
}

export function toParagraphs(text: string | null | undefined): string[] {
  return (text ?? '')
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean)
}

export function normalizeSiteSettings(
  raw: SiteSettingsRaw | null | undefined,
  config: ContentConfig,
): SiteSettings {
  const data = raw ?? {}
  const socialLinks = (data.socialLinks ?? [])
    .map((item, index) => {
      const link = sanitizeExternalUrl(item.url)
      return {
        key: item._key ?? `social-${index}`,
        label: (item.label ?? '').trim() || '外部链接',
        link,
      }
    })
    .filter((item) => item.link.safe)

  return {
    name: (data.name ?? '').trim() || FALLBACK_TEXT.noSiteName,
    role: (data.role ?? '').trim(),
    intro: (data.intro ?? '').trim(),
    email: (data.email ?? '').trim(),
    emailHref: sanitizeEmail(data.email),
    contactText: (data.contactText ?? '').trim(),
    socialLinks,
    seoTitle: (data.seoTitle ?? '').trim() || (data.name ?? '').trim() || FALLBACK_TEXT.noSiteName,
    seoDescription: (data.seoDescription ?? '').trim() || (data.intro ?? '').trim(),
    seoImageSrc: resolveImage(data.seoImage, config, '')?.src ?? null,
    theme: data.theme === 'dark' ? 'dark' : 'light',
  }
}

export function normalizeMediaItem(
  raw: MediaItemRaw,
  config: ContentConfig,
): ResolvedMedia {
  const key = raw._key || 'media'
  const layout: MediaLayout = MEDIA_LAYOUT_OPTIONS.includes(raw.layout as MediaLayout)
    ? (raw.layout as MediaLayout)
    : 'container'
  const title = (raw.title ?? '').trim()
  const caption = (raw.caption ?? '').trim()
  const alt = (raw.alt ?? '').trim() || title || caption
  const kind = raw.mediaType === 'gif' || raw.mediaType === 'video' ? raw.mediaType : 'image'

  if (kind === 'video') {
    const src = raw.video?.fixtureSrc ? withBase(raw.video.fixtureSrc) : null
    const supported = Boolean(src && /\.(mp4|webm)(?:\?.*)?$/i.test(src))
    const posterSrc = resolveImage(raw.poster, config, alt)?.src ?? null
    return {
      key,
      kind: 'video',
      title,
      caption,
      alt: alt || '作品短视频',
      layout,
      src: supported ? src : null,
      posterSrc,
      autoplayMuted: Boolean(raw.autoplayMuted),
      fallbackText: !src
        ? FALLBACK_TEXT.missingVideo
        : supported
          ? ''
          : FALLBACK_TEXT.unsupportedVideo,
    }
  }

  const imageRef = kind === 'gif' ? (raw.gif ?? raw.image) : (raw.image ?? raw.gif)
  const resolved = resolveImage(imageRef, config, alt || title || caption)

  if (!resolved) {
    return {
      key,
      kind,
      title,
      caption,
      alt: alt || '作品图片',
      layout,
      src: null,
      posterSrc: null,
      autoplayMuted: false,
      fallbackText: kind === 'gif' ? FALLBACK_TEXT.missingGif : FALLBACK_TEXT.missingMedia,
    }
  }

  return {
    key,
    kind,
    title,
    caption,
    alt: resolved.alt || alt || '作品图片',
    layout,
    src: resolved.src,
    width: resolved.width,
    height: resolved.height,
    aspectRatio: resolved.aspectRatio,
    posterSrc: null,
    autoplayMuted: false,
    fallbackText: '',
  }
}

export function normalizeWork(raw: WorkRaw, config: ContentConfig): Work {
  const slug = (raw.slug?.current ?? '').trim()
  return {
    id: raw._id,
    title: (raw.title ?? '').trim() || '未命名作品',
    slug: isValidSlug(slug) ? slug : slugify(raw.title ?? '', raw._id),
    category: (raw.category ?? '').trim() || '未分类',
    year: (raw.year ?? '').trim(),
    summary: (raw.summary ?? '').trim(),
    body: (raw.body ?? '').trim(),
    showOnHome: Boolean(raw.showOnHome),
    published: raw.published !== false,
    orderRank: raw.orderRank ?? '',
    cover: resolveImage(raw.cover, config, (raw.title ?? '').trim()),
    media: (raw.media ?? []).map((item) => normalizeMediaItem(item, config)),
  }
}

export function normalizeWorks(raws: WorkRaw[], config: ContentConfig): Work[] {
  return raws
    .filter((raw) => raw.published !== false)
    .map((raw) => normalizeWork(raw, config))
    .sort((a, b) => {
      if (a.orderRank && b.orderRank && a.orderRank !== b.orderRank) {
        return a.orderRank.localeCompare(b.orderRank)
      }
      return a.title.localeCompare(b.title, 'zh-CN')
    })
}

export function normalizeSection(
  raw: SectionRaw,
  config: ContentConfig,
  worksById: Map<string, Work>,
  allWorks: Work[],
): Section {
  const layout: LayoutOption = LAYOUT_OPTIONS.includes(raw.layout as LayoutOption)
    ? (raw.layout as LayoutOption)
    : 'container'
  const type = mapSectionType(raw._type)
  if (!type) {
    throw new Error(`未知的首页版块类型：${String(raw._type)}`)
  }
  const label = (raw.sectionLabel ?? '').trim() || type
  const base: Section = {
    key: raw._key || `${type}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    label,
    layout,
    title: (raw.title ?? '').trim(),
    role: (raw.role ?? '').trim(),
    intro: (raw.intro ?? '').trim(),
    portrait: null,
    background: null,
    heading: (raw.heading ?? '').trim(),
    body: (raw.body ?? '').trim(),
    aboutHeading: (raw.aboutHeading ?? '').trim(),
    aboutBody: (raw.aboutBody ?? '').trim(),
    contactHeading: (raw.contactHeading ?? '').trim(),
    contactBody: (raw.contactBody ?? '').trim(),
    featuredWorkIds: [],
    gallery: [],
    mediaFeature: null,
  }

  if (type === 'hero' || type === 'about') {
    base.portrait = resolveImage(raw.portrait, config, base.title || base.aboutHeading)
    if (type === 'hero') base.background = resolveImage(raw.background, config, '')
  }
  if (type === 'featuredWorks') {
    const refs = (raw.featuredWorks ?? [])
      .map((item) => item._ref ?? '')
      .filter(Boolean)
    base.featuredWorkIds = refs.filter((id) => worksById.has(id))
    if (base.featuredWorkIds.length === 0) {
      base.featuredWorkIds = allWorks.filter((w) => w.showOnHome).map((w) => w.id)
    }
  }
  if (type === 'gallery') {
    base.gallery = (raw.items ?? []).map((item) => normalizeMediaItem(item, config))
  }
  if (type === 'mediaFeature') {
    base.mediaFeature = raw.media ? normalizeMediaItem(raw.media, config) : null
  }
  return base
}

export function normalizeHomePage(
  raw: HomePageRaw | null | undefined,
  config: ContentConfig,
  works: Work[],
): Section[] {
  const sections = (raw?.sections ?? []).filter(
    (section) => section && mapSectionType(section._type) !== null,
  )
  const worksById = new Map(works.map((work) => [work.id, work]))
  return sections.map((section) => normalizeSection(section, config, worksById, works))
}

export function getFeaturedWorks(section: Section, works: Work[]): Work[] {
  const byId = new Map(works.map((w) => [w.id, w]))
  return section.featuredWorkIds
    .map((id) => byId.get(id))
    .filter((w): w is Work => Boolean(w))
}
