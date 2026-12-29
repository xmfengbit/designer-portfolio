import { describe, expect, it } from 'vitest'
import {
  FALLBACK_TEXT,
  getFeaturedWorks,
  isValidSlug,
  normalizeHomePage,
  normalizeMediaItem,
  normalizeSiteSettings,
  normalizeWorks,
  sanitizeEmail,
  sanitizeExternalUrl,
  slugify,
  toParagraphs,
} from '../web/src/lib/transform'
import type { HomePageRaw, MediaItemRaw, SiteSettingsRaw, WorkRaw } from '../web/src/lib/types'

const config = { projectId: 'local', dataset: 'local' }

const workA: WorkRaw = {
  _id: 'work-a',
  title: '作品 A',
  slug: { current: 'work-a' },
  category: '海报',
  year: '2026',
  cover: { _type: 'image', fixtureSrc: '/media/cover-a.jpg', fixtureWidth: 1200, fixtureHeight: 800 },
  summary: '摘要 A',
  body: '正文 A',
  showOnHome: true,
  published: true,
  orderRank: '000001',
  media: [],
}

const workB: WorkRaw = {
  _id: 'work-b',
  title: '作品 B',
  slug: { current: 'work-b' },
  category: '品牌',
  year: '2025',
  showOnHome: false,
  published: false,
  orderRank: '000002',
  media: [],
}

describe('slug 处理', () => {
  it('将英文标题与标点转换为规范 slug', () => {
    expect(slugify('My Poster / 2026!')).toBe('my-poster-2026')
    expect(slugify('  Multiple   Spaces  ')).toBe('multiple-spaces')
    expect(slugify('---Leading---')).toBe('leading')
  })

  it('纯中文标题使用 fallback 生成可用 slug', () => {
    expect(slugify('海报作品', 'work-abcd1234')).toBe('work-abcd1234')
    expect(slugify('海报作品')).toBe('work')
  })

  it('校验非法 slug 与规范化作品 slug', () => {
    expect(isValidSlug('demo-grid-composition')).toBe(true)
    expect(isValidSlug('-bad')).toBe(false)
    expect(isValidSlug('HasUpper')).toBe(false)
    expect(isValidSlug('double--dash')).toBe(false)

    const invalid = normalizeWorks(
      [{ ...workA, slug: { current: '非法/网址' } }],
      config,
    )
    expect(invalid[0].slug).toBe('a')
  })
})

describe('本地图片 / GIF / 视频映射', () => {
  it('本地普通图片输出仓库素材路径与尺寸', () => {
    const image: MediaItemRaw = {
      _key: 'm1',
      mediaType: 'image',
      caption: '静态图',
      image: {
        _type: 'image',
        fixtureSrc: '/media/poster.webp',
        fixtureWidth: 1200,
        fixtureHeight: 800,
        alt: '海报',
      },
    }
    const resolved = normalizeMediaItem(image, config)
    expect(resolved.kind).toBe('image')
    expect(resolved.src).toBe('/media/poster.webp')
    expect(resolved.width).toBe(1200)
    expect(resolved.height).toBe(800)
    expect(resolved.aspectRatio).toBe('1200 / 800')
  })

  it('GIF 保持文件路径且不生成静态图 srcset', () => {
    const gif: MediaItemRaw = {
      _key: 'm2',
      mediaType: 'gif',
      caption: '动图',
      gif: { _type: 'image', fixtureSrc: '/media/loop.gif' },
    }
    const resolved = normalizeMediaItem(gif, config)
    expect(resolved.kind).toBe('gif')
    expect(resolved.src).toBe('/media/loop.gif')
    expect(resolved.srcset).toBeUndefined()
  })

  it('视频识别 MP4/WebM 并保留封面与静音设置', () => {
    const video: MediaItemRaw = {
      _key: 'm4',
      mediaType: 'video',
      caption: '循环短视频',
      video: { _type: 'file', fixtureSrc: '/media/demo.mp4' },
      poster: { _type: 'image', fixtureSrc: '/media/poster.jpg' },
      autoplayMuted: true,
    }
    const resolved = normalizeMediaItem(video, config)
    expect(resolved.kind).toBe('video')
    expect(resolved.src).toBe('/media/demo.mp4')
    expect(resolved.posterSrc).toBe('/media/poster.jpg')
    expect(resolved.autoplayMuted).toBe(true)
  })
})

describe('媒体缺失或格式错误回退', () => {
  it('缺少图片与 GIF 时返回专用中文文案', () => {
    const image = normalizeMediaItem(
      { _key: 'missing-img', mediaType: 'image', caption: '空图片' },
      config,
    )
    const gif = normalizeMediaItem(
      { _key: 'missing-gif', mediaType: 'gif', caption: '空 GIF' },
      config,
    )
    expect(image.src).toBeNull()
    expect(image.fallbackText).toBe(FALLBACK_TEXT.missingMedia)
    expect(gif.src).toBeNull()
    expect(gif.fallbackText).toBe(FALLBACK_TEXT.missingGif)
  })

  it('视频缺失或不支持的扩展名不输出 video src', () => {
    const missing = normalizeMediaItem(
      { _key: 'v1', mediaType: 'video', caption: '空视频' },
      config,
    )
    expect(missing.src).toBeNull()
    expect(missing.fallbackText).toBe(FALLBACK_TEXT.missingVideo)

    const unsupported = normalizeMediaItem(
      {
        _key: 'v2',
        mediaType: 'video',
        caption: '不支持的格式',
        video: { _type: 'file', fixtureSrc: '/media/clip.avi' },
      },
      config,
    )
    expect(unsupported.src).toBeNull()
    expect(unsupported.fallbackText).toBe(FALLBACK_TEXT.unsupportedVideo)
  })
})

describe('内容模型转换与边界场景', () => {
  it('过滤未发布作品并按 orderRank 排序', () => {
    const later = { ...workA, _id: 'work-c', title: '作品 C', orderRank: '000003' }
    const works = normalizeWorks([later, workB, workA], config)
    expect(works.map((work) => work.id)).toEqual(['work-a', 'work-c'])
  })

  it('空作品列表和无 sections 首页正常返回空数组', () => {
    expect(normalizeWorks([], config)).toEqual([])
    expect(normalizeWorks([workB], config)).toEqual([])
    expect(normalizeHomePage(null, config, [])).toEqual([])
    expect(normalizeHomePage({ sections: [] }, config, [workA])).toEqual([])
  })

  it('精选作品遵守 showOnHome，并过滤未知版块类型', () => {
    const home: HomePageRaw = {
      sections: [
        {
          _key: 's1',
          _type: 'featuredWorks',
          layout: 'two-col',
        },
        {
          _key: 'unknown',
          _type: 'unknown' as 'hero',
        },
      ],
    }
    const works = normalizeWorks([workA], config)
    const sections = normalizeHomePage(home, config, works)
    expect(sections).toHaveLength(1)
    expect(getFeaturedWorks(sections[0], works).map((work) => work.id)).toEqual(['work-a'])
  })

  it('画廊与单件媒体从本地路径生成可展示数据', () => {
    const home: HomePageRaw = {
      sections: [
        {
          _key: 'gallery',
          _type: 'gallery',
          layout: 'three-col',
          items: [
            {
              _key: 'gif',
              mediaType: 'gif',
              caption: '动效',
              gif: { _type: 'image', fixtureSrc: '/media/loop.gif' },
            },
          ],
        },
        {
          _key: 'feature',
          _type: 'mediaFeature',
          layout: 'centered',
          media: {
            _key: 'video',
            mediaType: 'video',
            caption: '视频',
            video: { _type: 'file', fixtureSrc: '/media/demo.mp4' },
          },
        },
      ],
    }
    const sections = normalizeHomePage(home, config, [])
    expect(sections[0].gallery[0].src).toBe('/media/loop.gif')
    expect(sections[1].mediaFeature?.src).toBe('/media/demo.mp4')
  })
})

describe('站点设置、外部链接与文本', () => {
  it('网站设置转换并过滤不安全链接', () => {
    const settings: SiteSettingsRaw = {
      name: '测试设计师',
      role: '视觉设计师',
      intro: '简介',
      email: 'hello@example.com',
      contactText: '微信号：demo',
      theme: 'dark',
      socialLinks: [
        { _key: 'ok', label: '作品平台', url: 'https://example.com/portfolio' },
        { _key: 'bad', label: '危险链接', url: 'javascript:alert(1)' },
      ],
    }
    const result = normalizeSiteSettings(settings, config)
    expect(result.theme).toBe('dark')
    expect(result.emailHref).toBe('mailto:hello@example.com')
    expect(result.socialLinks).toHaveLength(1)
    expect(result.socialLinks[0].link.rel).toContain('noopener')
  })

  it('只放行 http/https 外链并拒绝危险协议', () => {
    expect(sanitizeExternalUrl('https://example.com').safe).toBe(true)
    expect(sanitizeExternalUrl('http://example.com').safe).toBe(true)
    expect(sanitizeExternalUrl('javascript:alert(1)').safe).toBe(false)
    expect(sanitizeExternalUrl('data:text/html,<script>').safe).toBe(false)
    expect(sanitizeExternalUrl('//example.com').safe).toBe(false)
    expect(sanitizeEmail('bad mail')).toBeNull()
  })

  it('正文按空行分段', () => {
    expect(toParagraphs('第一段\n\n第二段\n\n\n第三段')).toEqual(['第一段', '第二段', '第三段'])
  })
})
