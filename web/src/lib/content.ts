import fs from 'node:fs'
import path from 'node:path'
import demoFixture from '../../../fixtures/demo-content.json'
import type {
  DataMode,
  FileRef,
  FixtureFile,
  HomePageRaw,
  ImageRef,
  MediaItemRaw,
  SiteSettingsRaw,
  WorkRaw,
} from './types'
import { normalizeHomePage, normalizeSiteSettings, normalizeWorks } from './transform'

export interface PortfolioData {
  mode: DataMode
  isDemo: boolean
  siteSettings: ReturnType<typeof normalizeSiteSettings>
  sections: ReturnType<typeof normalizeHomePage>
  works: ReturnType<typeof normalizeWorks>
}

interface LocalSiteSettings extends Omit<SiteSettingsRaw, 'seoImage'> {
  seoImage?: string | null
}

interface LocalWork extends Omit<WorkRaw, '_id' | 'cover' | 'media' | 'slug'> {
  slug: string
  order?: number | null
  cover?: string | null
  media?: Array<{
    _key?: string
    mediaType?: 'image' | 'gif' | 'video'
    title?: string | null
    caption?: string | null
    alt?: string | null
    layout?: MediaItemRaw['layout']
    image?: string | null
    gif?: string | null
    video?: string | null
    poster?: string | null
    autoplayMuted?: boolean | null
  }>
}

function contentRoot(): string {
  const configured = (process.env.PORTFOLIO_CONTENT_DIR ?? '').trim()
  return configured ? path.resolve(configured) : path.resolve(process.cwd(), '..', 'content')
}

function readJson<T>(file: string, fallback: T): T {
  if (!fs.existsSync(file)) return fallback
  return JSON.parse(fs.readFileSync(file, 'utf8')) as T
}

function imageValue(value: string | null | undefined): ImageRef | null {
  const src = (value ?? '').trim()
  return src ? { _type: 'image', fixtureSrc: src } : null
}

function fileValue(value: string | null | undefined): FileRef | null {
  const src = (value ?? '').trim()
  return src ? { _type: 'file', fixtureSrc: src } : null
}

function mapLocalWork(raw: LocalWork, index: number): WorkRaw {
  const slug = (raw.slug ?? '').trim()
  return {
    _id: slug || `work-${index + 1}`,
    title: raw.title,
    slug: { current: slug },
    category: raw.category,
    year: raw.year,
    cover: imageValue(raw.cover),
    summary: raw.summary,
    body: raw.body,
    showOnHome: raw.showOnHome,
    published: raw.published,
    orderRank:
      typeof raw.order === 'number'
        ? String(Math.trunc(raw.order)).padStart(6, '0')
        : raw.orderRank,
    media: (raw.media ?? []).map((item, mediaIndex) => ({
      _key: item._key || `${slug || index}-media-${mediaIndex + 1}`,
      mediaType: item.mediaType ?? 'image',
      title: item.title,
      caption: item.caption,
      alt: item.alt,
      layout: item.layout,
      image: imageValue(item.image),
      gif: imageValue(item.gif),
      video: fileValue(item.video),
      poster: imageValue(item.poster),
      autoplayMuted: item.autoplayMuted,
    })),
  }
}

function loadLocalData(): PortfolioData {
  const root = contentRoot()
  const rawSettings = readJson<LocalSiteSettings>(path.join(root, 'site-settings.json'), {})
  const rawHomePage = readJson<HomePageRaw>(path.join(root, 'home-page.json'), { sections: [] })
  const worksDirectory = path.join(root, 'works')
  const localWorks = fs.existsSync(worksDirectory)
    ? fs
        .readdirSync(worksDirectory)
        .filter((name) => name.endsWith('.json'))
        .sort()
        .map((name) => readJson<LocalWork>(path.join(worksDirectory, name), {} as LocalWork))
        .filter((work) => Boolean(work.slug && work.title))
    : []

  const localConfig = { projectId: 'local', dataset: 'local' }
  const siteSettings: SiteSettingsRaw = {
    ...rawSettings,
    seoImage: imageValue(rawSettings.seoImage),
  }
  const works = normalizeWorks(localWorks.map(mapLocalWork), localConfig)
  const sections = normalizeHomePage(rawHomePage, localConfig, works)

  return {
    mode: 'local',
    isDemo: false,
    siteSettings: normalizeSiteSettings(siteSettings, localConfig),
    sections,
    works,
  }
}

function loadFixtureData(): PortfolioData {
  const fixture = demoFixture as FixtureFile
  const config = { projectId: 'fixture-local', dataset: 'fixture' }
  const works = normalizeWorks(fixture.works as WorkRaw[], config)
  return {
    mode: 'fixture',
    isDemo: true,
    siteSettings: normalizeSiteSettings(fixture.siteSettings as SiteSettingsRaw, config),
    sections: normalizeHomePage(fixture.homePage as HomePageRaw, config, works),
    works,
  }
}

export async function loadPortfolioData(): Promise<PortfolioData> {
  const mode = import.meta.env.PORTFOLIO_DATA_MODE === 'fixture' ? 'fixture' : 'local'
  return mode === 'fixture' ? loadFixtureData() : loadLocalData()
}
