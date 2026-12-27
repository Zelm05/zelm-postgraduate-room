import type { D1DatabaseLike } from '~/types/content'

// v6 D-044 站长推荐快捷网页（tool_shortcuts）：公开读，仅站长写
export interface ToolShortcutRow {
  id: number
  title: string
  url: string
  sort_order: number
  created_by: number | null
  created_at: string
}

export async function listToolShortcuts(db: D1DatabaseLike): Promise<ToolShortcutRow[]> {
  const { results } = await db.prepare('SELECT id, title, url, sort_order, created_by, created_at FROM tool_shortcuts ORDER BY sort_order ASC, id ASC').all<ToolShortcutRow>()
  return results ?? []
}

export async function getToolShortcut(db: D1DatabaseLike, id: number): Promise<ToolShortcutRow | null> {
  return db.prepare('SELECT id, title, url, sort_order, created_by, created_at FROM tool_shortcuts WHERE id = ?').bind(id).first<ToolShortcutRow>()
}

export async function createToolShortcut(db: D1DatabaseLike, input: { title: string; url: string; sortOrder: number; createdBy: number }): Promise<ToolShortcutRow | null> {
  return db.prepare('INSERT INTO tool_shortcuts (title, url, sort_order, created_by) VALUES (?, ?, ?, ?) RETURNING id, title, url, sort_order, created_by, created_at')
    .bind(input.title, input.url, input.sortOrder, input.createdBy).first<ToolShortcutRow>()
}

export async function updateToolShortcut(db: D1DatabaseLike, id: number, input: { title: string; url: string; sortOrder: number }): Promise<ToolShortcutRow | null> {
  return db.prepare('UPDATE tool_shortcuts SET title = ?, url = ?, sort_order = ? WHERE id = ? RETURNING id, title, url, sort_order, created_by, created_at')
    .bind(input.title, input.url, input.sortOrder, id).first<ToolShortcutRow>()
}

export async function deleteToolShortcut(db: D1DatabaseLike, id: number): Promise<boolean> {
  const res = await db.prepare('DELETE FROM tool_shortcuts WHERE id = ?').bind(id).run()
  return (res.meta?.changes ?? 0) > 0
}
