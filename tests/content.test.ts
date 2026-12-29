import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { normalizeHomePage, normalizeWorks } from '../web/src/lib/transform'
import type { FixtureFile, HomePageRaw, WorkRaw } from '../web/src/lib/types'

const root = process.cwd()
const fixture = JSON.parse(
  fs.readFileSync(path.resolve(root, 'fixtures/demo-content.json'), 'utf8'),
) as FixtureFile

describe('固定演示 fixture', () => {
  it('明确标记为演示内容并包含全部七种首页版块', () => {
    expect(fixture.notice).toContain('演示内容')
    expect(fixture.dataMode).toBe('fixture')
    const config = { projectId: 'fixture-local', dataset: 'fixture' }
    const works = normalizeWorks(fixture.works as WorkRaw[], config)
    const sections = normalizeHomePage(fixture.homePage as HomePageRaw, config, works)
    expect(sections.map((section) => section.type)).toEqual([
      'hero',
      'featuredWorks',
      'gallery',
      'mediaFeature',
      'textBlock',
      'about',
      'contact',
    ])
    expect(works).toHaveLength(3)
    expect(works[0].media.some((media) => media.kind === 'gif')).toBe(true)
    expect(works[0].media.some((media) => media.kind === 'video')).toBe(true)
  })
})

describe('Pages CMS 仓库内容配置', () => {
  it('包含正式内容文件、作品集合和媒体目录', () => {
    const pagesConfig = fs.readFileSync(path.resolve(root, '.pages.yml'), 'utf8')
    expect(pagesConfig).toContain('input: web/public/media')
    expect(pagesConfig).toContain('output: /media')
    expect(pagesConfig).toContain('path: content/site-settings.json')
    expect(pagesConfig).toContain('path: content/home-page.json')
    expect(pagesConfig).toContain('path: content/works')
    expect(pagesConfig).toContain('blockKey: _type')

    const settings = JSON.parse(
      fs.readFileSync(path.resolve(root, 'content/site-settings.json'), 'utf8'),
    ) as Record<string, unknown>
    const home = JSON.parse(
      fs.readFileSync(path.resolve(root, 'content/home-page.json'), 'utf8'),
    ) as HomePageRaw
    expect(settings.name).toBe('设计师作品集')
    expect(settings.theme).toBe('light')
    expect(home.sections?.map((section) => section._type)).toEqual([
      'hero',
      'featuredWorks',
      'contact',
    ])
  })

  it('正式作品目录初始为空，避免把演示作品冒充真实作品', () => {
    const worksDirectory = path.resolve(root, 'content/works')
    const jsonWorks = fs.readdirSync(worksDirectory).filter((name) => name.endsWith('.json'))
    expect(jsonWorks).toEqual([])
  })
})
