import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const deleteObject = vi.fn()
const PUBLIC_PREFIX = 'https://demo.supabase.co/storage/v1/object/public/zelm-attachments/'

vi.mock('../server/utils/supabaseStorage', () => ({
  deleteObject: (...args: unknown[]) => deleteObject(...args),
  publicObjectPrefix: () => PUBLIC_PREFIX,
}))

import {
  cleanupContentAttachments,
  extractAttachmentPaths,
  extractAttachmentUrls,
  storagePathFromUrl,
} from '../server/utils/attachment-cleanup'

interface AttachmentRow {
  id: number
  owner_id: number
  storage_path: string
}

// 最小 in-memory D1 模拟：只认 attachments 表，支持 storage_path IN (...) [AND owner_id = ?] 与 DELETE ... WHERE id IN (...)
function createFakeDb(rows: AttachmentRow[]) {
  const log: Array<{ sql: string; args: unknown[] }> = []
  function run(sql: string, args: unknown[]) {
    log.push({ sql, args })
    if (sql.startsWith('SELECT')) {
      const ownerIdx = sql.indexOf('AND owner_id = ?')
      const ownerId = ownerIdx >= 0 ? args[ownerIdx >= 0 ? args.length - 1 : args.length] : null
      const pathArgs = ownerIdx >= 0 ? args.slice(0, -1) : args
      return { results: rows.filter((r) => pathArgs.includes(r.storage_path) && (ownerIdx < 0 || r.owner_id === ownerId)).map((r) => ({ ...r })) }
    }
    if (sql.startsWith('DELETE')) {
      const ownerIdx = sql.indexOf('AND owner_id = ?')
      const ownerId = ownerIdx >= 0 ? args[args.length - 1] : null
      const idArgs = ownerIdx >= 0 ? args.slice(0, -1) : args
      for (let i = rows.length - 1; i >= 0; i--) {
        if (idArgs.includes(rows[i]!.id) && (ownerIdx < 0 || rows[i]!.owner_id === ownerId)) rows.splice(i, 1)
      }
      return { results: [] }
    }
    throw new Error('unexpected sql ' + sql)
  }
  const db = {
    prepare(sql: string) {
      return {
        bind(...args: unknown[]) {
          return {
            all: async () => run(sql, args) as { results: AttachmentRow[] },
            run: async () => { run(sql, args); return { success: true } },
          }
        },
      }
    },
  }
  return { db: db as unknown as Parameters<typeof cleanupContentAttachments>[1], rows, log }
}

const event = {} as unknown as Parameters<typeof cleanupContentAttachments>[0]

beforeEach(() => {
  deleteObject.mockReset()
  deleteObject.mockResolvedValue(undefined)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('附件级联清理（阶段 8）', () => {
  it('解析正文尾部附件标记并去重，附加关联 URL 合并去重', () => {
    const pathA = '2/aaa.png'
    const pathB = '2/bbb.pdf'
    const content = [
      '日记正文，提到一个不是标记的链接 https://example.com/x',
      '![图一](' + PUBLIC_PREFIX + pathA + ')',
      '[报告](' + PUBLIC_PREFIX + pathB + ')',
      '![图一重复](' + PUBLIC_PREFIX + pathA + ')',
    ].join('\n')
    const urls = extractAttachmentUrls(content, [PUBLIC_PREFIX + pathB, '  ', ''])
    expect(urls).toEqual([PUBLIC_PREFIX + pathA, PUBLIC_PREFIX + pathB])
    // 正文中间的行内链接不算附件
    expect(urls).not.toContain('https://example.com/x')
  })

  it('公共 URL 反解为 storage_path；外域 URL、相对路径穿越与非法字符被拒绝', () => {
    expect(storagePathFromUrl(PUBLIC_PREFIX + '2/aaa.png', PUBLIC_PREFIX)).toBe('2/aaa.png')
    expect(storagePathFromUrl(PUBLIC_PREFIX + '2/a.png?x=1#h', PUBLIC_PREFIX)).toBe('2/a.png')
    expect(storagePathFromUrl(PUBLIC_PREFIX + '2/a%20b.png', PUBLIC_PREFIX)).toBeNull()
    expect(storagePathFromUrl('https://evil.example/storage/v1/object/public/zelm-attachments/2/aaa.png', PUBLIC_PREFIX)).toBeNull()
    expect(storagePathFromUrl('../../etc/passwd', PUBLIC_PREFIX)).toBeNull()
    expect(storagePathFromUrl('/2/aaa.png', PUBLIC_PREFIX)).toBeNull()
    expect(storagePathFromUrl('2/bad name.png', PUBLIC_PREFIX)).toBeNull()
    expect(storagePathFromUrl('', PUBLIC_PREFIX)).toBeNull()
    const paths = extractAttachmentPaths(
      '![a](' + PUBLIC_PREFIX + '2/aaa.png)\n![b](https://other.example/x.png)',
      [PUBLIC_PREFIX + '2/aaa.png'],
      PUBLIC_PREFIX,
    )
    expect(paths).toEqual(['2/aaa.png'])
  })

  it('按 storage_path 命中附件行，逐条 deleteObject 后删除记录并去重', async () => {
    const p1 = '2/aaa.png'
    const p2 = '2/bbb.pdf'
    const { db, rows, log } = createFakeDb([
      { id: 10, owner_id: 2, storage_path: p1 },
      { id: 11, owner_id: 2, storage_path: p2 },
      { id: 12, owner_id: 3, storage_path: '3/other.png' },
    ])
    const content = '正文\n![a](' + PUBLIC_PREFIX + p1 + ')\n' + PUBLIC_PREFIX + ''
    const result = await cleanupContentAttachments(event, db, '正文\n![a](' + PUBLIC_PREFIX + p1 + ')\n[b](' + PUBLIC_PREFIX + p2 + ')\n[a2](' + PUBLIC_PREFIX + p1 + ')', { ownerId: 2, warn: () => {} })
    expect(result).toEqual({ removed: 2, failed: 0 })
    expect(deleteObject).toHaveBeenCalledTimes(2)
    expect(deleteObject.mock.calls.map((c) => c[1])).toEqual([p1, p2])
    expect(rows.map((r) => r.id)).toEqual([12])
    expect(log[0]!.sql).toContain('storage_path IN (?, ?)')
    expect(log[0]!.sql).toContain('AND owner_id = ?')
    expect(log[0]!.args).toEqual([p1, p2, 2])
    expect(log[1]!.sql).toBe('DELETE FROM attachments WHERE id IN (?, ?) AND owner_id = ?')
    expect(log[1]!.args).toEqual([10, 11, 2])
    expect(content.length).toBeGreaterThan(0)
  })

  it('无附件时不查询数据库也不触发 deleteObject', async () => {
    const { db, log } = createFakeDb([{ id: 1, owner_id: 2, storage_path: '2/aaa.png' }])
    const plain = await cleanupContentAttachments(event, db, '一段纯文字正文，没有附件标记', { ownerId: 2, warn: () => {} })
    expect(plain).toEqual({ removed: 0, failed: 0 })
    const foreign = await cleanupContentAttachments(event, db, '![x](https://evil.example/pic.png)', { ownerId: 2, warn: () => {} })
    expect(foreign).toEqual({ removed: 0, failed: 0 })
    expect(log).toEqual([])
    expect(deleteObject).not.toHaveBeenCalled()
  })

  it('只清理归属该作者的附件：他人同名路径不命中', async () => {
    const p = '2/aaa.png'
    const { db, rows, log } = createFakeDb([
      { id: 1, owner_id: 3, storage_path: p },
    ])
    const result = await cleanupContentAttachments(event, db, '![a](' + PUBLIC_PREFIX + p + ')', { ownerId: 2, warn: () => {} })
    expect(result).toEqual({ removed: 0, failed: 0 })
    expect(deleteObject).not.toHaveBeenCalled()
    expect(log).toHaveLength(1)
    expect(log[0]!.args).toEqual([p, 2])
    expect(rows).toHaveLength(1)
  })

  it('对象删除失败只记录结构化 warn，不抛错，不删该行记录，其余附件继续清理', async () => {
    const p1 = '2/fail.png'
    const p2 = '2/ok.png'
    const { db, rows } = createFakeDb([
      { id: 20, owner_id: 2, storage_path: p1 },
      { id: 21, owner_id: 2, storage_path: p2 },
    ])
    deleteObject.mockImplementation(async (_event: unknown, pathVal: string) => {
      if (pathVal === p1) throw new Error('上游 502')
    })
    const warnings: Array<Record<string, unknown>> = []
    const result = await cleanupContentAttachments(
      event,
      db,
      '[a](' + PUBLIC_PREFIX + p1 + ')\n[b](' + PUBLIC_PREFIX + p2 + ')',
      { ownerId: 2, warn: (entry) => warnings.push(entry) },
    )
    expect(result).toEqual({ removed: 1, failed: 1 })
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toMatchObject({
      level: 'warn',
      event: 'attachment_object_delete_failed',
      attachmentId: 20,
      storagePath: p1,
      reason: '上游 502',
    })
    expect(rows.map((r) => r.id)).toEqual([20])
  })

  it('全部对象删除失败时同样不抛错，返回 failed 计数', async () => {
    const p = '2/fail.png'
    const { db, rows } = createFakeDb([{ id: 30, owner_id: 2, storage_path: p }])
    deleteObject.mockRejectedValue(new Error('网络错误'))
    const warnings: Array<Record<string, unknown>> = []
    await expect(
      cleanupContentAttachments(event, db, '![a](' + PUBLIC_PREFIX + p + ')', { ownerId: 2, warn: (e) => warnings.push(e) }),
    ).resolves.toEqual({ removed: 0, failed: 1 })
    expect(warnings).toHaveLength(1)
    expect(rows).toHaveLength(1)
  })

  it('数据库异常被吞掉，返回失败计数并记录 attachment_cleanup_failed', async () => {
    const warn = vi.fn()
    const brokenDb = {
      prepare() {
        return {
          bind() {
            return { all: async () => { throw new Error('D1_ERROR') }, run: async () => ({ success: true }) }
          },
        }
      },
    } as unknown as Parameters<typeof cleanupContentAttachments>[1]
    deleteObject.mockReset()
    const result = await cleanupContentAttachments(event, brokenDb, '![a](' + PUBLIC_PREFIX + '2/a.png)', { ownerId: 2, warn })
    expect(result).toEqual({ removed: 0, failed: 1 })
    expect(warn).toHaveBeenCalledWith(expect.objectContaining({ level: 'warn', event: 'attachment_cleanup_failed' }))
  })

  it('五个删除入口均在删除前接入清理（源码层面）', () => {
    const root = fileURLToPath(new URL('..', import.meta.url))
    const files = [
      'server/api/diaries/[slug].delete.ts',
      'server/api/resources/[id].delete.ts',
      'server/api/works/[id].delete.ts',
      'server/api/posts/[id]/comments/[commentId]/delete.post.ts',
      'server/api/admin/content/[id]/delete.post.ts',
    ]
    for (const f of files) {
      const src = fs.readFileSync(path.join(root, f), 'utf8')
      expect(src, f).toContain('cleanupContentAttachments')
      expect(src, f).toContain('beforeDelete')
    }
  })
})
