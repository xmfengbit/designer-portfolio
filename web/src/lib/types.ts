export type DataMode = 'fixture' | 'local'

export type LayoutOption =
  | 'full'
  | 'container'
  | 'two-col'
  | 'three-col'
  | 'split'
  | 'centered'

export type MediaLayout = 'full' | 'container' | 'centered' | 'narrow'
export type MediaKind = 'image' | 'gif' | 'video'
export type SectionType =
  | 'hero'
  | 'featuredWorks'
  | 'gallery'
  | 'mediaFeature'
  | 'textBlock'
  | 'about'
  | 'contact'
export type ThemeName = 'light' | 'dark'

export interface ImageRef {
  _type?: 'image'
  alt?: string | null
  /** 本地仓库素材路径；演示 fixture 和 Pages CMS 上传素材共用 */
  fixtureSrc?: string | null
  fixtureWidth?: number | null
  fixtureHeight?: number | null
}

export interface FileRef {
  _type?: 'file'
  /** 本地仓库短视频路径 */
  fixtureSrc?: string | null
}

export interface SocialLinkRaw {
  _key?: string
  label?: string | null
  url?: string | null
}

export interface MediaItemRaw {
  _key: string
  mediaType: MediaKind
  title?: string | null
  caption?: string | null
  alt?: string | null
  layout?: MediaLayout | null
  image?: ImageRef | null
  gif?: ImageRef | null
  video?: FileRef | null
  poster?: ImageRef | null
  autoplayMuted?: boolean | null
}

export interface SectionRaw {
  _key: string
  _type: SectionType
  sectionLabel?: string | null
  layout?: LayoutOption | null
  title?: string | null
  role?: string | null
  intro?: string | null
  portrait?: ImageRef | null
  background?: ImageRef | null
  featuredWorks?: Array<{ _key?: string; _ref?: string }> | null
  items?: MediaItemRaw[] | null
  media?: MediaItemRaw | null
  heading?: string | null
  body?: string | null
  aboutHeading?: string | null
  aboutBody?: string | null
  contactHeading?: string | null
  contactBody?: string | null
}

export interface SiteSettingsRaw {
  name?: string | null
  role?: string | null
  intro?: string | null
  email?: string | null
  contactText?: string | null
  socialLinks?: SocialLinkRaw[] | null
  seoTitle?: string | null
  seoDescription?: string | null
  seoImage?: ImageRef | null
  theme?: ThemeName | null
}

export interface HomePageRaw {
  sections?: SectionRaw[] | null
}

export interface WorkRaw {
  _id: string
  title?: string | null
  slug?: { current?: string | null } | null
  category?: string | null
  year?: string | null
  cover?: ImageRef | null
  summary?: string | null
  body?: string | null
  showOnHome?: boolean | null
  published?: boolean | null
  media?: MediaItemRaw[] | null
  orderRank?: string | null
}

export interface SafeLink {
  href: string | null
  safe: boolean
  external: boolean
  rel: string
  target: string | undefined
}

export interface SocialLink {
  key: string
  label: string
  link: SafeLink
}

export interface SiteSettings {
  name: string
  role: string
  intro: string
  email: string
  emailHref: string | null
  contactText: string
  socialLinks: SocialLink[]
  seoTitle: string
  seoDescription: string
  seoImageSrc: string | null
  theme: ThemeName
}

export interface ResolvedImage {
  src: string
  srcset?: string
  sizes?: string
  width?: number
  height?: number
  aspectRatio?: string
  alt: string
}

export interface ResolvedMedia {
  key: string
  kind: MediaKind
  title: string
  caption: string
  alt: string
  layout: MediaLayout
  src: string | null
  srcset?: string
  sizes?: string
  width?: number
  height?: number
  aspectRatio?: string
  posterSrc: string | null
  autoplayMuted: boolean
  fallbackText: string
}

export interface Section {
  key: string
  type: SectionType
  label: string
  layout: LayoutOption
  title: string
  role: string
  intro: string
  portrait: ResolvedImage | null
  background: ResolvedImage | null
  heading: string
  body: string
  aboutHeading: string
  aboutBody: string
  contactHeading: string
  contactBody: string
  featuredWorkIds: string[]
  gallery: ResolvedMedia[]
  mediaFeature: ResolvedMedia | null
}

export interface Work {
  id: string
  title: string
  slug: string
  category: string
  year: string
  summary: string
  body: string
  showOnHome: boolean
  published: boolean
  orderRank: string
  cover: ResolvedImage | null
  media: ResolvedMedia[]
}

export interface FixtureFile {
  notice: string
  dataMode: 'fixture'
  siteSettings: SiteSettingsRaw
  homePage: HomePageRaw
  works: WorkRaw[]
}
