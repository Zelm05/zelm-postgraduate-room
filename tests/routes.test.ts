import { describe, expect, it } from 'vitest'
import {
  matchPattern,
  isAuthRequiredPath,
  isAdminPath,
  safeRedirectPath,
  resolveContentUrl,
  resolveAssetPath,
  isPrimaryNavPath,
  PRIMARY_NAV_PATHS,
  ROUTES,
} from '../constants/routes'
import { isNavActive } from '../constants/nav'

describe('matchPattern（路由匹配）', () => {
  it('静态与参数模式', () => {
    expect(matchPattern('/study-room/life', '/study-room/life')).toBe(true)
    expect(matchPattern('/study-room/life', '/study-room/life/2')).toBe(false)
    expect(matchPattern('/study-room/works/:slug', '/study-room/works/12')).toBe(true)
    expect(matchPattern('/study-room/works/:slug', '/study-room/works/12/edit')).toBe(false)
    expect(matchPattern('/admin/:param*', '/admin/users/3')).toBe(true)
    expect(matchPattern('/admin/:param*', '/admin')).toBe(true)
  })
})

describe('isAuthRequiredPath / isAdminPath', () => {
  it('需要登录的路径', () => {
    for (const p of ['/community/new', '/chat', '/chat/abc', '/notifications', '/me', '/me/badges', '/settings', '/admin', '/admin/users']) {
      expect(isAuthRequiredPath(p), p).toBe(true)
    }
    for (const p of ['/', '/study-room/life', '/community', '/u/2', '/tools']) {
      expect(isAuthRequiredPath(p), p).toBe(false)
    }
  })

  it('忽略查询串', () => {
    expect(isAuthRequiredPath('/chat?conv=1')).toBe(true)
    expect(isAdminPath('/admin/users?x=1')).toBe(true)
    expect(isAdminPath('/settings')).toBe(false)
  })

  it('管理后台', () => {
    expect(isAdminPath('/admin')).toBe(true)
    expect(isAdminPath('/admin/content')).toBe(true)
    expect(isAdminPath('/administrator')).toBe(false)
  })
})

describe('isNavActive', () => {
  it('home 精确匹配', () => {
    expect(isNavActive('home', '/')).toBe(true)
    expect(isNavActive('home', '/tools')).toBe(false)
  })
  it('life / works 覆盖详情前缀', () => {
    expect(isNavActive('life', '/study-room/life')).toBe(true)
    expect(isNavActive('life', '/study-room/life/3')).toBe(true)
    expect(isNavActive('works', '/study-room/works/9')).toBe(true)
    expect(isNavActive('life', '/study-room/life-extra')).toBe(false)
  })
  it('其余项前缀匹配', () => {
    expect(isNavActive('community', '/community')).toBe(true)
    expect(isNavActive('community', '/community/1')).toBe(true)
    expect(isNavActive('chat', '/chat')).toBe(true)
    expect(isNavActive('tools', '/tools')).toBe(true)
    expect(isNavActive('tools', '/toolshop')).toBe(false)
  })
})

describe('isPrimaryNavPath', () => {
  it('七个主导航路径及其子路径命中', () => {
    expect(PRIMARY_NAV_PATHS.length).toBe(7)
    for (const p of ['/', '/study-room/life', '/study-room/resources', '/study-room/works', '/community', '/chat', '/tools']) {
      expect(isPrimaryNavPath(p), p).toBe(true)
    }
    // 详情页不属于主导航：主界面 → 详情走 push
    expect(isPrimaryNavPath('/study-room/works/9')).toBe(false)
    expect(isPrimaryNavPath('/community/1')).toBe(false)
    // 查询串与尾斜杠忽略
    expect(isPrimaryNavPath('/chat?with=2')).toBe(true)
    expect(isPrimaryNavPath('/tools/')).toBe(true)
    expect(isPrimaryNavPath('/settings')).toBe(false)
    expect(isPrimaryNavPath('/u/2')).toBe(false)
    expect(isPrimaryNavPath('https://evil.com')).toBe(false)
  })
})

describe('safeRedirectPath', () => {
  it('接受站内相对路径', () => {
    expect(safeRedirectPath('/a?b=1#c')).toBe('/a?b=1#c')
    expect(safeRedirectPath('/settings')).toBe('/settings')
    expect(safeRedirectPath('/chat?with=2#msg')).toBe('/chat?with=2#msg')
  })
  it('拒绝协议相对 / 反斜杠 / 编码绕过 / 绝对 URL / 控制字符', () => {
    for (const bad of [
      '//evil.com',
      '/\\evil.com',
      '/%2f%2fevil.com',
      '/%5c%5cevil.com',
      'https://evil.com',
      'http://evil.com/x',
      'javascript:alert(1)',
      '\\evil.com',
      '/a\nb',
      '/a\u0000b',
      '/\tevil',
      'evil.com',
      '',
      '   ',
    ]) {
      expect(safeRedirectPath(bad, '/fallback'), bad).toBe('/fallback')
    }
  })
  it('数组取首项；非字符串回退', () => {
    expect(safeRedirectPath(['/ok', '//evil.com'])).toBe('/ok')
    expect(safeRedirectPath(['//evil.com', '/ok'], '/fallback')).toBe('/fallback')
    expect(safeRedirectPath(undefined, '/fallback')).toBe('/fallback')
    expect(safeRedirectPath(null, '/fallback')).toBe('/fallback')
    expect(safeRedirectPath(123, '/fallback')).toBe('/fallback')
  })
  it('默认 fallback 为首页', () => {
    expect(safeRedirectPath('//evil.com')).toBe(ROUTES.home)
  })
  it('query 内编码值原样保留', () => {
    expect(safeRedirectPath('/chat?with=%2F%2Fevil')).toBe('/chat?with=%2F%2Fevil')
  })
})

describe('resolveContentUrl / resolveAssetPath', () => {
  it('外链原样返回，站内相对路径补 /', () => {
    expect(resolveContentUrl('https://example.com/a.pdf')).toBe('https://example.com/a.pdf')
    expect(resolveContentUrl('http://example.com/a')).toBe('http://example.com/a')
    expect(resolveContentUrl('/uploads/a.pdf')).toBe('/uploads/a.pdf')
    expect(resolveContentUrl('uploads/a.pdf')).toBe('/uploads/a.pdf')
    expect(resolveContentUrl('')).toBe('')
  })
  it('图片资源路径补 /images/', () => {
    expect(resolveAssetPath('avatars/avatar-1.svg')).toBe('/images/avatars/avatar-1.svg')
    expect(resolveAssetPath('/avatars/avatar-1.svg')).toBe('/images/avatars/avatar-1.svg')
    expect(resolveAssetPath('https://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png')
    expect(resolveAssetPath('')).toBe('')
  })
})
