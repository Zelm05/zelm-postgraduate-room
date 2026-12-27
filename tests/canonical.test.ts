import { describe, expect, it } from 'vitest'
import { CANONICAL_QUERY_KEYS, canonicalPathWithQuery } from '../constants/routes'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

describe('canonical 白名单查询参数（阶段 5）', () => {
  it('首页与普通路径不拼 ?', () => {
    expect(canonicalPathWithQuery('/')).toBe('/')
    expect(canonicalPathWithQuery('')).toBe('/')
    expect(canonicalPathWithQuery('/community')).toBe('/community')
  })

  it('列表页保留合规的 page 参数', () => {
    expect(canonicalPathWithQuery('/community?page=2')).toBe('/community?page=2')
    expect(canonicalPathWithQuery('/community?tab=hot&page=3')).toBe('/community?page=3')
    expect(canonicalPathWithQuery('/admin/users?q=%E9%98%BF&page=2')).toBe('/admin/users?page=2&q=%E9%98%BF')
  })

  it('剔除白名单外参数、空参数、非法 page 与重复值', () => {
    expect(canonicalPathWithQuery('/chat?conv=3&with=7')).toBe('/chat')
    expect(canonicalPathWithQuery('/community?page=&sort=')).toBe('/community')
    expect(canonicalPathWithQuery('/community?page=abc')).toBe('/community')
    expect(canonicalPathWithQuery('/community?page=0&page=2')).toBe('/community?page=2')
    expect(canonicalPathWithQuery('/community?sort=hot&kind=post&tag=%E8%8B%B1%E8%AF%AD&q=zen&page=2&x=1#sec')).toBe(
      '/community?page=2&sort=hot&tag=%E8%8B%B1%E8%AF%AD&kind=post&q=zen',
    )
  })

  it('规范化尾斜杠与 hash', () => {
    expect(canonicalPathWithQuery('/community/?page=2#top')).toBe('/community?page=2')
    expect(canonicalPathWithQuery('/tools/')).toBe('/tools')
  })

  it('sitemap.xml 保持 22 条静态路由且不读取数据库', () => {
    const src = readFileSync(resolve(process.cwd(), 'server/routes/sitemap.xml.ts'), 'utf8')
    const routes = [...src.matchAll(/^  '([^']+)',$/gm)].map((m) => m[1])
    expect(routes.length).toBe(22)
    expect(src).not.toMatch(/getDb|query\(|SELECT /i)
    expect(src).toMatch(/动态路由/)
  })

  it('canonical 白名单参数键固定', () => {
    expect(CANONICAL_QUERY_KEYS).toEqual(['page', 'sort', 'tag', 'kind', 'q'])
  })
})
