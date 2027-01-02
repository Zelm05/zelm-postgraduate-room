import { describe, expect, it, vi } from 'vitest'
import { likePattern, normalizeKeyword } from '../utils/search'
import { normalizeTodoList, normalizeWeekPlan } from '../composables/useToolStore'

describe('F1 搜索关键词归一化与 LIKE 转义', () => {
  it('trim、空值、60 字截断（按码点）', () => {
    expect(normalizeKeyword('  考研   ')).toBe('考研')
    expect(normalizeKeyword('   ')).toBeNull()
    expect(normalizeKeyword(undefined)).toBeNull()
    const long = '字'.repeat(100)
    expect(normalizeKeyword(long)?.length).toBe(60)
    expect(Array.from(normalizeKeyword(long)!).length).toBe(60)
    expect(normalizeKeyword(long, 5)).toBe('字字字字字')
  })

  it('转义 \\、% 与 _，不泄漏通配符', () => {
    expect(likePattern('a%b_c\\d')).toBe('%a\\%b\\_c\\\\d%')
    expect(likePattern(normalizeKeyword('  a%b  '))).toBe('%a\\%b%')
    expect(likePattern('')).toBeNull()
    expect(likePattern(null)).toBeNull()
  })
})

describe('F3 旧格式工具数据归一化', () => {
  it('旧 {id,text,done} 待办可读且补齐字段', () => {
    const list = normalizeTodoList([{ id: 'a', text: '旧任务', done: true }, { id: 'b', text: '新任务', done: false, due: '2026-12-30', priority: 'high' }])
    expect(list).toHaveLength(2)
    expect(list[0]).toMatchObject({ id: 'a', text: '旧任务', done: true, priority: 'normal', order: 0 })
    expect(list[1]).toMatchObject({ due: '2026-12-30', priority: 'high', order: 1 })
    expect(normalizeTodoList('bad')).toEqual([])
  })

  it('旧 string[] 周计划可读并转成可勾选条目', () => {
    const plan = normalizeWeekPlan([{ day: '周一', items: ['背单词', { id: 'x', text: '真题', done: true }] }])
    const mon = plan.find((d) => d.day === '周一')!
    expect(mon.items).toHaveLength(2)
    expect(mon.items[0]).toMatchObject({ text: '背单词', done: false })
    expect(mon.items[1]).toMatchObject({ id: 'x', text: '真题', done: true })
    expect(plan.filter((d) => d.day !== '周一').every((d) => d.items.length === 0)).toBe(true)
  })
})

describe('F3 工具导出 / 导入校验', () => {
  it('version 与 TOOL_KEYS 白名单校验，非法输入不覆盖现有数据', async () => {
    const { TOOL_KEYS, exportTools, importTools } = await import('../composables/useToolStore')
    expect(TOOL_KEYS).toEqual(['todo', 'week', 'pomodoro', 'stopwatch', 'breathing', 'countdown'])
    const store = new Map<string, string>()
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => { store.set(k, v) },
      },
    })
    store.set('dsh_tools:guest:todo', JSON.stringify([{ id: '1', text: '原数据', done: false }]))
    const exported = exportTools('dsh_tools:guest:')
    expect(exported.version).toBe(1)
    expect(exported.tools.todo).toEqual([{ id: '1', text: '原数据', done: false }])
    expect(importTools('dsh_tools:guest:', '{bad json')).toMatchObject({ ok: false })
    expect(importTools('dsh_tools:guest:', { version: 2, tools: {} })).toMatchObject({ ok: false })
    expect(importTools('dsh_tools:guest:', { version: 1, tools: { hack: 1 } })).toMatchObject({ ok: false })
    expect(store.get('dsh_tools:guest:todo')).toBe(JSON.stringify([{ id: '1', text: '原数据', done: false }]))
    const ok = importTools('dsh_tools:guest:', JSON.stringify({ version: 1, tools: { todo: [{ id: '2', text: '新数据', done: true }] } }))
    expect(ok).toEqual({ ok: true, keys: ['todo'] })
    expect(store.get('dsh_tools:guest:todo')).toContain('新数据')
    vi.unstubAllGlobals()
  })
})
